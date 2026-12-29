import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getStorage } from 'firebase-admin/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';
import { getBestPlan, memberProfileRefs } from '@/lib/project-server';
import { SUBSCRIPTION_PLANS } from '@/config/subscription-plans';
import { FieldValue } from 'firebase-admin/firestore';

interface ImportData {
  titre: string;
  prix: number;
  charges?: number;
  surface: number;
  pieces: number;
  chambres?: number;
  adresse: string;
  ville: string;
  codePostal: string;
  description: string;
  photos: string[] | Array<{url: string; base64: string; mimeType: string}>;
  etage?: number;
  ascenseur?: boolean;
  meuble?: boolean;
  lienAnnonce: string;
}

// Comparer le nom d'hôte, pas l'URL entière : "http://interne/?leboncoin.fr" doit être refusé
function isHttpsUrlOn(value: unknown, domains: string[]): value is string {
  if (typeof value !== 'string') return false;
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === 'https:' && domains.some(d => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    // Parser le body en premier (req.json() ne peut être appelé qu'une fois)
    const body = await req.json();
    const { url, projectId, userName } = body;

    const user = await authenticate(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    const userId = user.uid;
    const token = req.headers.get('Authorization')!.slice('Bearer '.length);

    if (typeof projectId !== 'string' || !projectId || projectId.includes('/')) {
      return NextResponse.json({ error: 'projectId requis' }, { status: 400 });
    }
    if (!isHttpsUrlOn(url, ['leboncoin.fr', 'seloger.com', 'pap.fr'])) {
      return NextResponse.json({ error: 'URL non supportée' }, { status: 400 });
    }

    // L'Admin SDK contourne les règles Firestore : vérifier l'appartenance et la limite ici
    const projet = (await adminDb.collection('projets').doc(projectId).get()).data();
    if (!projet?.membresUids?.includes(userId)) {
      return NextResponse.json({ error: 'Projet introuvable' }, { status: 404 });
    }
    const profiles = await adminDb.getAll(...memberProfileRefs(projet.membresUids));
    const maxAppartements = SUBSCRIPTION_PLANS[getBestPlan(profiles.map(p => p.data()))].features.maxAppartements;
    if (maxAppartements !== -1) {
      const existing = await adminDb.collection('appartements').where('projectId', '==', projectId).count().get();
      if (existing.data().count >= maxAppartements) {
        return NextResponse.json({ error: `Limite de ${maxAppartements} appartements atteinte` }, { status: 403 });
      }
    }

    // Appeler la Cloud Function pour scraper via HTTP direct
    const projectIdEnv = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectIdEnv && process.env.NODE_ENV !== 'development') {
      console.error('NEXT_PUBLIC_FIREBASE_PROJECT_ID manquant en production');
      return NextResponse.json(
        { error: 'Configuration serveur incorrecte (project ID manquant)' },
        { status: 500 }
      );
    }

    // Utiliser la production si forcé ou si pas en dev
    const useProduction = process.env.FORCE_PRODUCTION_FUNCTIONS === 'true' ||
                          process.env.NODE_ENV !== 'development';

    // Connecter à l'émulateur Functions en développement (seulement si pas forcé en production)
    if (process.env.NODE_ENV === 'development' && !useProduction) {
      try {
        const functions = getFunctions();
        connectFunctionsEmulator(functions, 'localhost', 5001);
      } catch (e) {
        // Déjà connecté ou erreur, continuer
      }
    }

    const functionUrl = useProduction
      ? `https://us-central1-${projectIdEnv}.cloudfunctions.net/importAppartement`
      : 'http://localhost:5001/notre-appart/us-central1/importAppartement';

    // En dev avec émulateur + production des functions, le token échoue côté Cloud Function.
    // On envoie le secret partagé pour que la fonction accepte l'appel.
    const apiSecret = process.env.IMPORT_APPARTEMENT_SECRET;
    const useSecret = useProduction &&
      process.env.NODE_ENV === 'development' &&
      !!apiSecret;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (useSecret) {
      headers['X-Import-Secret'] = apiSecret;
    } else {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000); // 90s (la fonction peut prendre 60s)

    let functionResponse: Response;
    try {
      console.log('Appel de la Cloud Function:', functionUrl, useSecret ? '(auth par secret)' : '');
      functionResponse = await fetch(functionUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ url }),
        signal: controller.signal,
      });
    } catch (fetchError: unknown) {
      clearTimeout(timeoutId);
      const msg = fetchError instanceof Error ? fetchError.message : String(fetchError);
      console.error('Erreur lors de l\'appel à la Cloud Function:', msg);

      // Si on est en dev et que c'est une erreur de connexion, suggérer de lancer l'émulateur
      if (process.env.NODE_ENV === 'development' &&
          (msg.includes('ECONNREFUSED') || msg.includes('fetch failed') || msg.includes('Failed to fetch'))) {
        return NextResponse.json(
          {
            error: 'Impossible de se connecter à l\'émulateur Functions. Lancez "firebase emulators:start --only functions,auth,firestore,storage" ou ajoutez FORCE_PRODUCTION_FUNCTIONS=true dans .env.local'
          },
          { status: 503 }
        );
      }

      return NextResponse.json(
        { error: `Erreur réseau: ${msg}` },
        { status: 500 }
      );
    } finally {
      clearTimeout(timeoutId);
    }

    const responseText = await functionResponse.text();

    if (!functionResponse.ok) {
      let errorMessage = `Erreur HTTP ${functionResponse.status}`;
      let errorPayload: Record<string, unknown> = { error: errorMessage };
      try {
        const errorData = JSON.parse(responseText) as Record<string, unknown>;
        if (errorData?.error) errorMessage = String(errorData.error);
        if (errorData?.requiresManualInput !== undefined) errorPayload.requiresManualInput = errorData.requiresManualInput;
        if (errorData?.captchaDetected !== undefined) errorPayload.captchaDetected = errorData.captchaDetected;
      } catch {
        if (responseText && responseText.length < 200) errorMessage = responseText;
      }
      errorPayload.error = errorMessage;
      console.error('Cloud Function erreur:', functionResponse.status, responseText.slice(0, 500));
      return NextResponse.json(errorPayload, { status: functionResponse.status >= 500 ? 502 : functionResponse.status });
    }

    let functionResult: unknown;
    try {
      functionResult = JSON.parse(responseText);
    } catch {
      console.error('Réponse Cloud Function non-JSON:', responseText.slice(0, 500));
      throw new Error('Réponse invalide de la Cloud Function');
    }
    console.log('Réponse de la Cloud Function:', JSON.stringify(functionResult, null, 2));

    const response = functionResult as { success: boolean; data?: ImportData; error?: string };

    if (!response.success || !response.data) {
      console.error('Erreur dans la réponse:', response);
      return NextResponse.json(
        { error: response.error || 'Erreur lors de l\'import' },
        { status: 500 }
      );
    }

    const importData = response.data;
    console.log('Données importées:', JSON.stringify(importData, null, 2));

    // Les photos sont rangées sous l'ID de l'appartement, comme l'exigent les règles Storage
    const docRef = adminDb.collection('appartements').doc();

    // Télécharger les photos vers Firebase Storage
    const photoUrls: string[] = [];
    const photos = Array.isArray(importData.photos) ? importData.photos : [];

    for (let i = 0; i < photos.length && i < 10; i++) {
      const photo = photos[i];
      try {
        let blob: Blob;
        let mimeType: string;

        // Si on a des données base64 (depuis Puppeteer)
        if (typeof photo === "object" && "base64" in photo && photo.base64) {
          // Convertir base64 en Blob
          const base64Data = photo.base64;
          mimeType = photo.mimeType || "image/jpeg";

          // Décoder le base64
          const byteCharacters = atob(base64Data);
          const byteNumbers = new Array(byteCharacters.length);
          for (let j = 0; j < byteCharacters.length; j++) {
            byteNumbers[j] = byteCharacters.charCodeAt(j);
          }
          const byteArray = new Uint8Array(byteNumbers);
          blob = new Blob([byteArray], { type: mimeType });
        } else {
          // Sinon, télécharger depuis l'URL (fallback)
          const photoUrl = typeof photo === "string" ? photo : (photo as any).url;
          if (!isHttpsUrlOn(photoUrl, ['leboncoin.fr'])) continue;

          const imageResponse = await fetch(photoUrl, {
            redirect: 'error',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Referer': 'https://www.leboncoin.fr/',
              'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
            },
          });

          if (!imageResponse.ok) {
            console.warn(`Photo non accessible (${imageResponse.status}): ${photoUrl}`);
            continue;
          }

          blob = await imageResponse.blob();
          mimeType = blob.type || "image/jpeg";
        }

        // Vérifier la taille (max 5MB)
        if (blob.size > 5 * 1024 * 1024) {
          console.warn(`Photo trop grande (${blob.size} bytes), ignorée`);
          continue;
        }

        // Vérifier que c'est bien une image
        if (!mimeType.startsWith('image/')) {
          console.warn(`Le fichier n'est pas une image (${mimeType}), ignoré`);
          continue;
        }

        // Générer un nom unique avec timestamp pour éviter les collisions
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(7);
        const extension = mimeType.split('/')[1] || 'jpg';
        const fileName = `appartements/${docRef.id}/${timestamp}-${random}.${extension}`;
        const downloadToken = randomUUID();

        // Upload avec l'Admin SDK : le serveur n'a pas de session Firebase côté client
        const bucket = getStorage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
        await bucket.file(fileName).save(Buffer.from(await blob.arrayBuffer()), {
          contentType: mimeType,
          metadata: { metadata: { firebaseStorageDownloadTokens: downloadToken } },
        });
        const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(fileName)}?alt=media&token=${downloadToken}`;
        photoUrls.push(downloadUrl);
        console.log(`Photo uploadée avec succès: ${downloadUrl}`);
      } catch (error: any) {
        console.error(`Erreur lors du téléchargement de la photo:`, error.message);
        // Continuer avec les autres photos
      }
    }

    console.log(`${photoUrls.length} photos téléchargées sur ${photos.length} tentatives`);

    // Créer l'appartement dans Firestore
    // Ne pas inclure les champs undefined (Firestore ne les accepte pas)
    const appartementData: any = {
      projectId,
      titre: importData.titre,
      adresse: importData.adresse,
      ville: importData.ville,
      codePostal: importData.codePostal,
      prix: importData.prix,
      surface: importData.surface,
      pieces: importData.pieces,
      chambres: importData.chambres || importData.pieces - 1, // Estimation si non fourni
      visite: false,
      photos: photoUrls,
      avantages: [],
      inconvenients: [],
      lienAnnonce: importData.lienAnnonce,
      createdBy: userId,
      createdByName: userName || 'Utilisateur',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    // Ajouter les champs optionnels seulement s'ils sont définis
    if (importData.charges !== undefined && importData.charges !== null) {
      appartementData.charges = importData.charges;
    }
    if (importData.etage !== undefined && importData.etage !== null) {
      appartementData.etage = importData.etage;
    }
    if (importData.ascenseur !== undefined && importData.ascenseur !== null) {
      appartementData.ascenseur = importData.ascenseur;
    }
    if (importData.meuble !== undefined && importData.meuble !== null) {
      appartementData.meuble = importData.meuble;
    }
    if (importData.description) {
      appartementData.description = importData.description;
    }

    // Utiliser Admin SDK pour créer le document (contourne les règles Firestore)
    await docRef.set(appartementData);

    return NextResponse.json({
      success: true,
      appartementId: docRef.id,
      data: {
        ...appartementData,
        id: docRef.id,
      },
    });
  } catch (error: any) {
    console.error('Erreur lors de l\'import:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'import de l\'appartement' },
      { status: 500 }
    );
  }
}
