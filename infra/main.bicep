targetScope = 'subscription'

@description('azd environment name used for tagging and default resource names.')
param environmentName string

@description('Azure region for all resources.')
param location string

@description('Container App name.')
param containerAppName string = 'ajaia-docs-pw'

@description('Container image. Keep the currently deployed image on later provisions.')
param containerImageName string = 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'

@description('CPU cores for the Next.js container.')
param containerCpu string = '0.25'

@description('Memory for the Next.js container.')
param containerMemory string = '0.5Gi'

@description('Minimum replicas. Zero is preferred if the public URL still works.')
param minReplicas int = 0

@description('Maximum replicas. SQLite requires a single replica.')
param maxReplicas int = 1

@secure()
@description('Production session signing secret.')
param sessionSecret string

var tags = {
  'azd-env-name': environmentName
  project: 'ajaia-docs'
}

resource rg 'Microsoft.Resources/resourceGroups@2023-07-01' = {
  name: 'rg-${environmentName}'
  location: location
  tags: tags
}

module resources './modules/resources.bicep' = {
  name: 'resources'
  scope: rg
  params: {
    location: location
    tags: tags
    containerAppName: containerAppName
    containerImageName: containerImageName
    containerCpu: containerCpu
    containerMemory: containerMemory
    minReplicas: minReplicas
    maxReplicas: maxReplicas
    sessionSecret: sessionSecret
  }
}

output AZURE_RESOURCE_GROUP string = rg.name
output AZURE_CONTAINER_REGISTRY_ENDPOINT string = resources.outputs.registryLoginServer
output AZURE_CONTAINER_REGISTRY_NAME string = resources.outputs.registryName
output AZURE_CONTAINER_APP_NAME string = resources.outputs.containerAppName
output AZURE_CONTAINER_APP_ENVIRONMENT_NAME string = resources.outputs.environmentName
output AZURE_STORAGE_ACCOUNT_NAME string = resources.outputs.storageAccountName
output AZURE_STORAGE_FILE_SHARE_NAME string = resources.outputs.fileShareName
output SERVICE_AJAIA_DOCS_URI string = resources.outputs.appUrl
output WEB_URL string = resources.outputs.appUrl
