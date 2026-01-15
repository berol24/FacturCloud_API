# 🎨 Guide Frontend - Ajouter IBAN et BIC

## 📋 Situation

Le backend est prêt et accepte les champs `iban` et `bic`. Il faut maintenant ajouter ces champs dans le **frontend** pour que les utilisateurs puissent les saisir.

---

## 🎯 Où ajouter les champs ?

Vous devez modifier **2 formulaires** :

1. **Formulaire de création/modification de Client (Entreprise)**
2. **Formulaire de création/modification de Facture** (pour préremplir et modifier IBAN/BIC)

---

## 📝 1. Formulaire Client/Entreprise

### Champs à ajouter

Ajoutez deux champs dans votre formulaire de création/modification de client :

```typescript
// Exemple avec React + TypeScript
interface ClientFormData {
  nom: string;
  email: string;
  siret?: string;
  raison_sociale?: string;
  adresse_ligne1?: string;
  // ... autres champs existants
  iban?: string;      // ← NOUVEAU
  bic?: string;       // ← NOUVEAU
}
```

### Exemple de formulaire (React)

```tsx
import { useState } from 'react';

function ClientForm({ client, onSubmit }) {
  const [formData, setFormData] = useState({
    nom: client?.nom || '',
    email: client?.email || '',
    siret: client?.siret || '',
    raison_sociale: client?.raison_sociale || '',
    adresse_ligne1: client?.adresse_ligne1 || '',
    code_postal: client?.code_postal || '',
    ville: client?.ville || '',
    // ... autres champs
    iban: client?.iban || '',      // ← NOUVEAU
    bic: client?.bic || '',        // ← NOUVEAU
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* ... champs existants ... */}
      
      {/* Section Informations bancaires */}
      <div className="form-section">
        <h3>Coordonnées bancaires</h3>
        
        <div className="form-group">
          <label htmlFor="iban">IBAN *</label>
          <input
            type="text"
            id="iban"
            value={formData.iban}
            onChange={(e) => setFormData({ ...formData, iban: e.target.value })}
            placeholder="FR76 1234 5678 9012 3456 7890 123"
            maxLength={34}
            pattern="[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}"
          />
          <small>Format international (15-34 caractères)</small>
        </div>

        <div className="form-group">
          <label htmlFor="bic">BIC (SWIFT)</label>
          <input
            type="text"
            id="bic"
            value={formData.bic}
            onChange={(e) => setFormData({ ...formData, bic: e.target.value })}
            placeholder="BNPAFRPPXXX"
            maxLength={11}
            pattern="[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?"
          />
          <small>Code SWIFT (8-11 caractères)</small>
        </div>
      </div>

      <button type="submit">Enregistrer</button>
    </form>
  );
}
```

### Exemple avec Vue.js

```vue
<template>
  <form @submit.prevent="handleSubmit">
    <!-- ... champs existants ... -->
    
    <!-- Section Informations bancaires -->
    <div class="form-section">
      <h3>Coordonnées bancaires</h3>
      
      <div class="form-group">
        <label for="iban">IBAN</label>
        <input
          type="text"
          id="iban"
          v-model="formData.iban"
          placeholder="FR76 1234 5678 9012 3456 7890 123"
          maxlength="34"
          pattern="[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}"
        />
        <small>Format international (15-34 caractères)</small>
      </div>

      <div class="form-group">
        <label for="bic">BIC (SWIFT)</label>
        <input
          type="text"
          id="bic"
          v-model="formData.bic"
          placeholder="BNPAFRPPXXX"
          maxlength="11"
          pattern="[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?"
        />
        <small>Code SWIFT (8-11 caractères)</small>
      </div>
    </div>

    <button type="submit">Enregistrer</button>
  </form>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  client: Object
});

const formData = ref({
  nom: props.client?.nom || '',
  email: props.client?.email || '',
  // ... autres champs
  iban: props.client?.iban || '',      // ← NOUVEAU
  bic: props.client?.bic || '',        // ← NOUVEAU
});

const handleSubmit = async () => {
  await emit('submit', formData.value);
};
</script>
```

---

## 📝 2. Formulaire de Facture

### Préremplir depuis le client

Lors de la création/modification d'une facture, préremplissez IBAN/BIC depuis le client sélectionné :

```typescript
// Exemple React
function FactureForm({ client, onSubmit }) {
  const [factureData, setFactureData] = useState({
    // ... autres champs
    client: {
      nom: client?.nom || '',
      siret: client?.siret || '',
      // ... autres champs
      iban: client?.iban || '',      // ← Prérempli depuis le client
      bic: client?.bic || '',         // ← Prérempli depuis le client
    }
  });

  // Quand le client change, mettre à jour IBAN/BIC
  useEffect(() => {
    if (client) {
      setFactureData(prev => ({
        ...prev,
        client: {
          ...prev.client,
          iban: client.iban || '',
          bic: client.bic || '',
        }
      }));
    }
  }, [client]);

  return (
    <form>
      {/* ... autres champs ... */}
      
      {/* Section Client (modifiable) */}
      <div className="form-section">
        <h3>Informations client</h3>
        {/* ... autres champs client ... */}
        
        <div className="form-group">
          <label>IBAN</label>
          <input
            type="text"
            value={factureData.client.iban}
            onChange={(e) => setFactureData({
              ...factureData,
              client: { ...factureData.client, iban: e.target.value }
            })}
            placeholder="FR76 1234 5678 9012 3456 7890 123"
          />
        </div>

        <div className="form-group">
          <label>BIC</label>
          <input
            type="text"
            value={factureData.client.bic}
            onChange={(e) => setFactureData({
              ...factureData,
              client: { ...factureData.client, bic: e.target.value }
            })}
            placeholder="BNPAFRPPXXX"
          />
        </div>
      </div>
    </form>
  );
}
```

---

## 🎨 Styles CSS (optionnel)

```css
.form-section {
  margin-top: 2rem;
  padding: 1.5rem;
  background: #f5f5f5;
  border-radius: 8px;
}

.form-section h3 {
  margin-bottom: 1rem;
  color: #333;
  font-size: 1.1rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #555;
}

.form-group input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.form-group input:focus {
  outline: none;
  border-color: #4A90D9;
  box-shadow: 0 0 0 3px rgba(74, 144, 217, 0.1);
}

.form-group small {
  display: block;
  margin-top: 0.25rem;
  color: #666;
  font-size: 0.875rem;
}
```

---

## ✅ Validation (optionnel)

### Validation IBAN

```typescript
function validateIBAN(iban: string): boolean {
  // Format basique : 2 lettres pays + 2 chiffres + 4 caractères + jusqu'à 30 caractères
  const ibanRegex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}$/;
  const cleaned = iban.replace(/\s/g, '').toUpperCase();
  return cleaned.length >= 15 && cleaned.length <= 34 && ibanRegex.test(cleaned);
}

function validateBIC(bic: string): boolean {
  // Format : 4 lettres banque + 2 lettres pays + 2 caractères (optionnel: 3 caractères)
  const bicRegex = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
  const cleaned = bic.replace(/\s/g, '').toUpperCase();
  return cleaned.length >= 8 && cleaned.length <= 11 && bicRegex.test(cleaned);
}
```

---

## 📡 Appel API

### Créer un client avec IBAN/BIC

```typescript
async function createClient(clientData: ClientFormData) {
  const response = await fetch('/api/clients', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      nomClient: clientData.nom,
      email: clientData.email,
      siret: clientData.siret,
      // ... autres champs
      iban: clientData.iban,      // ← NOUVEAU
      bic: clientData.bic,        // ← NOUVEAU
    })
  });
  return response.json();
}
```

### Mettre à jour un client

```typescript
async function updateClient(clientId: number, clientData: ClientFormData) {
  const response = await fetch(`/api/clients/${clientId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      nom: clientData.nom,
      email: clientData.email,
      // ... autres champs
      iban: clientData.iban,      // ← NOUVEAU
      bic: clientData.bic,        // ← NOUVEAU
    })
  });
  return response.json();
}
```

### Créer une facture avec IBAN/BIC modifié

```typescript
async function createFacture(factureData: FactureFormData) {
  const response = await fetch('/api/invoices', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      clientId: factureData.clientId,
      // ... autres champs
      client: {
        // ... autres champs client
        iban: factureData.client.iban,      // ← NOUVEAU
        bic: factureData.client.bic,        // ← NOUVEAU
      }
    })
  });
  return response.json();
}
```

---

## 🎯 Checklist

- [ ] Ajouter les champs `iban` et `bic` dans le formulaire de création de client
- [ ] Ajouter les champs `iban` et `bic` dans le formulaire de modification de client
- [ ] Préremplir `iban` et `bic` dans le formulaire de facture depuis le client
- [ ] Permettre la modification d'`iban` et `bic` dans le formulaire de facture
- [ ] Ajouter la validation (optionnel mais recommandé)
- [ ] Tester la création d'un client avec IBAN/BIC
- [ ] Tester la modification d'un client pour ajouter IBAN/BIC
- [ ] Tester la création d'une facture avec IBAN/BIC prérempli
- [ ] Vérifier que le PDF affiche bien IBAN/BIC (déjà fait côté backend)

---

## 💡 Astuces

1. **Formatage automatique** : Vous pouvez formater l'IBAN avec des espaces tous les 4 caractères pour une meilleure lisibilité
2. **Validation en temps réel** : Validez l'IBAN/BIC pendant la saisie
3. **Placeholder** : Utilisez des exemples clairs dans les placeholders
4. **Aide contextuelle** : Ajoutez un petit texte d'aide sous chaque champ

---

## 📝 Résumé

Le backend est **déjà prêt** et accepte les champs `iban` et `bic`. Il vous suffit d'ajouter ces champs dans vos formulaires frontend et de les envoyer dans les requêtes API.

Les champs sont **optionnels**, donc vous pouvez les ajouter progressivement sans casser l'existant.
