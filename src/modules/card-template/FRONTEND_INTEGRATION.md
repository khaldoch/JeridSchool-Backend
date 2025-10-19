# Card Template API Integration Guide

## 1. Get All Card Templates
- **Endpoint:** `GET /api/card-templates`
- **Description:** Fetch a list of all available card templates.
- **Response:**
  ```json
  [
    {
      "id": "string",
      "name": "string",
      "previewImageUrl": "string",
      "config": { /* template config */ },
      "description": "string",
      "etablissementId": "string"
    }
  ]
  ```

## 2. Get a Single Card Template
- **Endpoint:** `GET /api/card-templates/{id}`
- **Description:** Fetch details for a specific card template.

## 3. Create a Card Template (Admin Only)
- **Endpoint:** `POST /api/card-templates`
- **Payload:**
  ```json
  {
    "name": "string",
    "previewImageUrl": "string (optional)",
    "config": { /* template config (JSON, HTML/CSS, etc.) */ },
    "description": "string (optional)",
    "etablissementId": "string"
  }
  ```

## 4. Update a Card Template (Admin Only)
- **Endpoint:** `PATCH /api/card-templates/{id}`
- **Payload:** (any of the fields above)

## 5. Delete a Card Template (Admin Only)
- **Endpoint:** `DELETE /api/card-templates/{id}`

---

## How to Use in Card Assignment
- When creating or updating a card, provide a `templateId` (the ID of the selected template) and the card-specific `data` object.
- The backend will use the template's config and the card's data to render or preview the card.

### Attributes to use:
- `templateId` (string): The ID of the selected card template.
- `data` (object): Card-specific data (e.g., studentName, photoUrl, etc.).

---

## Card Preview (Planned)
- **Endpoint:** `POST /api/cards/preview`
- **Payload:**
  ```json
  {
    "data": { /* card-specific data */ },
    "templateId": "string"
  }
  ```
- **Response:** Preview image URL or preview data.

---

If you need more details or a specific endpoint, let us know! 