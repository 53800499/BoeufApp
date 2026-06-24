/** @format */
import * as SQLite from "expo-sqlite";

// Définition locale du type SQLResultSet
type SQLResultSet = {
  insertId?: number;
  rowsAffected: number;
  rows: {
    length: number;
    item: (index: number) => any;
    _array: any[];
  };
};

export type Alert = {
  id?: number;
  type: string;
  message: string;
  date: string;
  videoUri?: string | null;
  screenshotUri?: string | null;
  read?: boolean;
};

type SQLiteRunResult = {
  rowsAffected: number;
  lastInsertRowId?: number;
};

const databaseName = "alerts.db";
const db = SQLite.openDatabaseSync(databaseName);

const log = (label: string, data: any) =>
  console.log(`[SQLite] ${label}:`, data);

// Vérifier si la table existe
const checkTableExists = async (): Promise<boolean> => {
  try {
    const result = db.getAllSync(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='alerts';"
    );
    return result.length > 0;
  } catch (error) {
    console.error("Error checking if table exists:", error);
    return false;
  }
};

// 🟢 Initialisation de la base
export const initDatabase = async () => {
  try {
    const tableExists = await checkTableExists();

    if (!tableExists) {
      // Créer la table avec la nouvelle structure
      db.execSync(`
        CREATE TABLE IF NOT EXISTS alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL,
          message TEXT NOT NULL,
          date TEXT NOT NULL,
          videoUri TEXT,
          screenshotUri TEXT,
          read INTEGER DEFAULT 0
        );
      `);
      log("Table 'alerts'", "created with new structure");

      // Créer les alertes par défaut
      await createDefaultAlerts();
    } else {
      // Vérifier si la colonne 'read' existe
      try {
        db.getFirstSync("SELECT read FROM alerts LIMIT 1;");
      } catch (error) {
        // Si la colonne n'existe pas, l'ajouter
        db.execSync("ALTER TABLE alerts ADD COLUMN read INTEGER DEFAULT 0;");
        log("Column 'read'", "added to table");
      }
    }
  } catch (error) {
    console.error("Error initializing database:", error);
    throw error;
  }
};

// 🟢 Ajouter une alerte
export const addAlert = (alert: Alert): Promise<number> => {
  return new Promise((resolve, reject) => {
    try {
      const result = db.runSync(
        `INSERT INTO alerts (type, message, date, videoUri, screenshotUri, read) VALUES (?, ?, ?, ?, ?, ?);`,
        [
          alert.type,
          alert.message,
          alert.date,
          alert.videoUri || null,
          alert.screenshotUri || null,
          alert.read ? 1 : 0
        ]
      );
      log("Alert added", result.lastInsertRowId);
      resolve(result.lastInsertRowId as number);
    } catch (error) {
      console.error("Error adding alert:", error);
      reject(error);
    }
  });
};

// 🟢 Récupérer toutes les alertes
export const getAlerts = (): Promise<Alert[]> => {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getAllSync(`SELECT * FROM alerts ORDER BY date DESC;`);
      const alerts = result.map((row: any) => ({
        ...row,
        read: Boolean(row.read)
      }));
      log("Fetched alerts", alerts.length);
      resolve(alerts as Alert[]);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      reject(error);
    }
  });
};

// 🟢 Récupérer une alerte par ID
export const getAlertById = (id: number): Promise<Alert | null> => {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getFirstSync(`SELECT * FROM alerts WHERE id = ?;`, [
        id
      ]);
      if (result) {
        resolve({
          ...result,
          read: Boolean(result.read)
        } as Alert);
      } else {
        resolve(null);
      }
    } catch (error) {
      console.error("Error fetching alert by ID:", error);
      reject(error);
    }
  });
};

// 🟡 Supprimer toutes les alertes
export const deleteAllAlerts = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    try {
      db.runSync(`DELETE FROM alerts;`);
      log("All alerts deleted", "");
      resolve(true);
    } catch (error) {
      console.error("Error deleting all alerts:", error);
      reject(error);
    }
  });
};

// 🔴 Supprimer une alerte par ID
export const deleteAlertById = (id: number): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    try {
      const result = db.runSync(`DELETE FROM alerts WHERE id = ?;`, [id]);
      log("Alert deleted", result.rowsAffected);
      resolve(result.rowsAffected > 0);
    } catch (error) {
      console.error("Error deleting alert by ID:", error);
      reject(error);
    }
  });
};

// 🟢 Marquer une alerte comme lue
export const markAlertAsRead = (id: number): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    try {
      const result = db.runSync(`UPDATE alerts SET read = 1 WHERE id = ?;`, [
        id
      ]);
      log("Alert marked as read", result.rowsAffected);
      resolve(result.rowsAffected > 0);
    } catch (error) {
      console.error("Error marking alert as read:", error);
      reject(error);
    }
  });
};

// 🟢 Créer des alertes par défaut
export const createDefaultAlerts = async (): Promise<void> => {
  const defaultAlerts: Alert[] = [
    {
      type: "présence",
      message: "Détection de mouvement dans l'enclos",
      date: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
      videoUri: null,
      screenshotUri: null,
      read: false
    },
    {
      type: "caméra",
      message: "Perte de connexion avec la caméra de l'enclos",
      date: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
      videoUri: null,
      screenshotUri: null,
      read: false
    },
    {
      type: "alerte",
      message: "Il manque un boeuf dans l'enclos",
      date: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5 hours ago
      videoUri: null,
      screenshotUri: null,
      read: false
    },
    {
      type: "présence",
      message: "Mouvement suspect détecté près de la barrière principale",
      date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 24 hours ago
      videoUri: null,
      screenshotUri: null,
      read: false
    }
  ];

  try {
    // Ajouter les alertes par défaut
    for (const alert of defaultAlerts) {
      await addAlert(alert);
    }
    log("Default alerts created", defaultAlerts.length);
  } catch (error) {
    console.error("Error creating default alerts:", error);
    throw error;
  }
};
