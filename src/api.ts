import Express, { json } from "express";
import { DB } from "./services/ORM/DB.mjs";
import Cors from 'cors';
import Routes from "./controllers/routes.mjs";
import { createServer, Server } from "http";
import { DefaultErrorHandler } from "./middleware/default-error-handler.middleware.mjs";


start().then(
  (server) => {
    
    const shutdown = async () => {     
      console.info("Shutting down server..."); 
      await stop(server);
      console.info("Shutting down database connection...");
      await DB.Close();
      console.info("Shutdown complete.");
    };

    // For nodemon restarts
    process.once('SIGUSR2', async function () {
      await shutdown();
      process.kill(process.pid, 'SIGUSR2');
    });

    // For app termination
    process.on('SIGINT', async function () {
      await shutdown();
      process.exit(0);
    });

    // For Heroku app termination
    process.on('SIGTERM',  async function () {
      await shutdown();
      process.exit(0);
    });
  }
);


async function start() {
  // Récupérer le port des variables d'environnement ou préciser une valeur par défaut
  const PORT = process.env.PORT || 5050;

  // Créer l'objet Express
  const app = Express();
  const httpServer = createServer(app);

  // Créer la connexion à la base de données, et la stocker dans l'application Express
  const db = new DB();
  app.set("db", db);

  // Configurer CORS
  app.use(Cors())

  // L'appli parse le corps du message entrant comme du json
  app.use(json());

  // Enregistrer les routes
  app.use(Routes);

  // Gestionnaire d'erreurs par défaut
  app.use(DefaultErrorHandler);

  // Lancer le serveur
  httpServer.listen(PORT,
    () => {
      console.info("API Listening on port " + PORT);      
    }
  );

  return httpServer;
}

async function stop(server: Server|undefined) {
  if (!server) { return; }
  return new Promise<void>(
    (resolve, reject) => {
      server.close(
        (err) => {
          if (err) {
            reject(err);            
          } else {
            resolve();
          }
        }
      )
    }
  );  
}


