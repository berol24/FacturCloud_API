# My-Invoice

## Local development environment

This project uses [Dev Containers](https://code.visualstudio.com/docs/devcontainers/containers), which means a full Dev-Environment can be created using VSCode and Docker (including a deployed database).

To get it to work locally :

1. (Windows only) : Install WSL
  - Make sure that you have **Virtualisation** enabled in your BIOS
  - In your Windows settings, make sure that you have enabled WSL (Windows Subsystem for Linux) and "Platform for Virtual Machines" [How ?](https://community.microcenter.com/kb/articles/690-how-to-enable-or-disable-windows-features-in-windows-11)
  - You may need to install [this update](https://wslstorestorage.blob.core.windows.net/wslblob/wsl_update_x64.msi)
  - Open the Microsoft Store, and search for Ubuntu. Install it.
2. [Install Docker Desktop](https://www.docker.com/products/docker-desktop/)
3. [Install VSCode](https://code.visualstudio.com/download)
4. In VSCode, open the Extensions Tab, and install the extension "Dev Container"
5. Open the **folder of this project** in VSCode. Be careful to open the folder containing the `.devcontainer` and `src` directories! In the Explorer window of VSCode, you should see the following hierarchy only :

```
FULLSTACK-SAMPLE
 |- .devcontainer
 |- src
 |- tools
 |- docker-compose.dev.yml
 |- ...
```


6. Run in Container : We wish to start the Docker containers for your environment. Press `F1`, start typing "Dev Container"... and amongst the options choose "Rebuild and Reopen in Container".
  - A Docker container containing an Ubuntu environment with NodeJS already installed is deployed, and VSCode attaches to this container.
  - A second Docker container is created containing an instance of MariaDB
  
If you consult Docker Desktop, you will see you development environment :

![](./docs/devcontainer/docker-desktop.png)

7. Once running, you can open a new terminal (on the menu of VSCode). You should see a Linux prompt, open in the directory `/home/dev`. If you type `node -v`, you should see the version of node.

## Setup the database

The first time you run this project, you need to set up the local database. 

Database migrations can be found under `src/migrations/*`.

You can run them (inside the Dev Container) using:

```bash
# Create the database "my_invoice"
mycli -h dbms -u root < src/migrations/migration.001.sql 
# Create the tables "invoice and invoice article" inside the database "my_invoice"
mycli -h dbms -u root my_invoice < src/migrations/migration.002.sql 
```

In the dev-environment, you can run the commands as `root` with the password `rootpassword` (this is defined in the [docker-compose.dev.yml](./docker-compose.dev.yml)).


## Run the API

To run the api: 

```bash
npm run api
```

The API starts listening on port 5050. 

A [PostMan Collection](https://www.postman.com) that tests the available endpoints is available [here](./test/My-Invoice.postman_collection.json)


## (For informational purposes only) Docker Image for Development

The DevContainer for this project depends on a pre-configured Docker Image that is defined [in ./tools/devcontainer/Dockerfile](./tools/devcontainer/Dockerfile).

I build this image and deployed it to my provider's Image repository with the following instruction: 

```bash
cd tools/devcontainer

# Build the image for amd and arm architectures
docker buildx build --platform linux/amd64,linux/arm64  -t api_dev_vscode -f ./Dockerfile .

# Find the image
docker image ls | grep "api_dev_vscode"  

# Retag the image to name it correctly according to my cloud provider
docker tag api_dev_vscode rg.fr-par.scw.cloud/api-code-samples-vscode/vscode_api:2.0.2

# Set the access keys as an environment variable
SCW_SECRET_KEY=
docker login rg.fr-par.scw.cloud/api-code-samples-vscode -u nologin --password-stdin <<< "$SCW_SECRET_KEY"

# Upload the image to the Image repository
docker push rg.fr-par.scw.cloud/api-code-samples-vscode/vscode_api:2.0.2
``````