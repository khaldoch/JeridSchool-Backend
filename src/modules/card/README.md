# Card Module

This module provides API endpoints for managing establishment cards. Each establishment can have a card with theme and color preferences that can be customized from the frontend.

## Features

- Create, read, update, and delete establishment cards
- Store theme and color preferences
- Support for additional customization via JSONB preferences
- Role-based access control
- Automatic establishment detection for admin users
- Generate and download user cards based on establishment card template

## Card Entity Structure

Each card has the following properties:

| Property | Type | Description |
|----------|------|-------------|
| id | UUID | Unique identifier |
| themeNumber | number | Theme number for the card (1-10) |
| colorNumber | number | Color number for the card (1-10) |
| preferences | JSONB | Card preferences and theme settings |
| etablissementId | UUID | ID of the establishment this card belongs to |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last update timestamp |
| createdBy | UUID | ID of the user who created the card |
| updatedBy | UUID | ID of the user who last updated the card |

The `preferences` object has the following structure:

```typescript
preferences: {
  theme?: {
    id: string; // e.g., 'red-classic', 'blue-professional'
    name: string; // e.g., 'Red Classic', 'Blue Professional'
    primaryColor: string; // Hex color code
    secondaryColor: string; // Hex color code
    accentColor: string; // Hex color code
    textColor: string; // Hex color code
  },
  fontStyle?: string; // e.g., 'modern', 'classic'
  additionalInfo?: string; // e.g., 'Valid until DEC 2024'
  customFields?: {
    cardLayout?: 'horizontal' | 'vertical';
    showQRCode?: boolean;
    [key: string]: any; // Other custom fields
  }
}
```

## API Endpoints

### 1. Get Card for Establishment

```
GET /establishments/:establishmentId/card
```

**Public Endpoint (No Authentication Required)**

**Response:**
Returns the card configuration for the specified establishment.

### 2. Create Card for Establishment

```
POST /establishments/:establishmentId/card
```

**Required Role:** ADMIN or SUPER_ADMIN

**Request Body:**
```json
{
  "themeNumber": 1,
  "colorNumber": 1,
  "preferences": {
    "theme": {
      "id": "red-classic",
      "name": "Red Classic",
      "primaryColor": "#c41e3a",
      "secondaryColor": "#f5f5f5",
      "accentColor": "#ffcc00",
      "textColor": "#ffffff"
    },
    "fontStyle": "modern",
    "additionalInfo": "Valid until DEC 2024",
    "customFields": {
      "cardLayout": "horizontal",
      "showQRCode": true
    }
  }
}
```

**Notes for Admin users:**
- The establishment ID is automatically set from the URL parameter
- Admin users can only create cards for their own establishment

**Notes for SuperAdmin users:**
- Can create cards for any establishment
- The establishment ID is taken from the URL parameter

### 3. Update Card for Establishment

```
PATCH /establishments/:establishmentId/card
```

**Required Role:** ADMIN or SUPER_ADMIN

**Request Body:**
```json
{
  "themeNumber": 2,
  "colorNumber": 3,
  "preferences": {
    "theme": {
      "id": "blue-professional",
      "name": "Blue Professional",
      "primaryColor": "#0047ab",
      "secondaryColor": "#ffffff",
      "accentColor": "#ffd700",
      "textColor": "#000000"
    }
  }
}
```

**Notes:**
- Only the properties included in the request body will be updated
- If no card exists for the establishment, a new one will be created
- Admin users can only update cards for their own establishment
- For the `preferences` field, the update will merge with existing preferences rather than replacing them completely

### 4. Delete Card for Establishment

```
DELETE /establishments/:establishmentId/card
```

**Required Role:** ADMIN or SUPER_ADMIN

**Notes:**
- Admin users can only delete cards for their own establishment

### 5. Generate Card for User

```
GET /users/:userId/card
```

**Required Role:** ADMIN, SUPER_ADMIN, TEACHER, or STUDENT

**Response:**
Returns HTML that can be rendered to display the user's card based on their establishment's card configuration.

### 6. Download Card as PDF

```
GET /users/:userId/card/download
```

**Required Role:** ADMIN, SUPER_ADMIN, TEACHER, or STUDENT

**Response:**
Returns a PDF file containing the user's card.

## Implementation Example

### Fetching Card for an Establishment

```javascript
async function fetchEstablishmentCard(establishmentId) {
  try {
    const response = await fetch(`/api/establishments/${establishmentId}/card`);

    if (response.ok) {
      const card = await response.json();
      return card;
    } else {
      console.error('Failed to fetch card');
    }
  } catch (error) {
    console.error('Error fetching card:', error);
  }
}
```

### Creating a New Card

```javascript
async function createEstablishmentCard(establishmentId, token) {
  try {
    const cardData = {
      themeNumber: 1,
      colorNumber: 2,
      preferences: {
        theme: {
          id: "red-classic",
          name: "Red Classic",
          primaryColor: "#c41e3a",
          secondaryColor: "#f5f5f5",
          accentColor: "#ffcc00",
          textColor: "#ffffff"
        },
        fontStyle: "modern",
        additionalInfo: "Valid until DEC 2024",
        customFields: {
          cardLayout: "horizontal",
          showQRCode: true
        }
      }
    };

    const response = await fetch(`/api/establishments/${establishmentId}/card`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(cardData)
    });

    if (response.ok) {
      const newCard = await response.json();
      return newCard;
    } else {
      console.error('Failed to create card');
    }
  } catch (error) {
    console.error('Error creating card:', error);
  }
}
```

### Updating a Card

```javascript
async function updateEstablishmentCard(establishmentId, themeNumber, colorNumber, token) {
  try {
    const response = await fetch(`/api/establishments/${establishmentId}/card`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        themeNumber,
        colorNumber
      })
    });

    if (response.ok) {
      const updatedCard = await response.json();
      return updatedCard;
    } else {
      console.error('Failed to update card');
    }
  } catch (error) {
    console.error('Error updating card:', error);
  }
}
```

### Generating a User Card

```javascript
async function generateUserCard(userId) {
  try {
    const response = await fetch(`/api/users/${userId}/card`);

    if (response.ok) {
      const html = await response.text();
      // Render the HTML in a container
      document.getElementById('card-container').innerHTML = html;
    } else {
      console.error('Failed to generate card');
    }
  } catch (error) {
    console.error('Error generating card:', error);
  }
}
```

### Downloading a User Card as PDF

```javascript
function downloadUserCardPDF(userId) {
  // Redirect to the download endpoint
  window.location.href = `/api/users/${userId}/card/download`;
}
```
