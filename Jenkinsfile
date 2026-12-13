pipeline {
    agent any

    tools {
        nodejs 'NodeJS-22'
    }

    environment {
        PATH = "/opt/homebrew/bin:/usr/local/bin:${env.PATH}"
        CI = 'true'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    stages {
        stage('Checkout Source Code') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/srithvik179-svg/smart-subscription-manager.git'
            }
        }

        stage('Install Backend Dependencies') {
            steps {
                dir('backend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Backend ESLint') {
            steps {
                dir('backend') {
                    sh 'npm run lint'
                }
            }
        }

        stage('Backend Tests & Coverage') {
            steps {
                dir('backend') {
                    sh 'npm run test:coverage'
                }
            }
        }

        stage('Install Frontend Dependencies') {
            steps {
                dir('frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Frontend ESLint') {
            steps {
                dir('frontend') {
                    sh 'npm run lint'
                }
            }
        }

        stage('Build Frontend') {
            steps {
                dir('frontend') {
                    sh 'npm run build'
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                withSonarQubeEnv('SonarQube') {
                    sh '''
                        if command -v sonar-scanner >/dev/null 2>&1; then
                            sonar-scanner
                        else
                            npx --yes @sonar/scan
                        fi
                    '''
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                script {
                    if (!fileExists('Dockerfile')) {
                        error('Dockerfile not found in repository root. Add a Dockerfile before running the Docker build stage for smart-subscription-manager:latest.')
                    }
                    sh 'docker build -t smart-subscription-manager:latest .'
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline succeeded for ${env.JOB_NAME} #${env.BUILD_NUMBER}. All lint, test, SonarQube, and Docker build checks passed."
        }
        failure {
            echo "Pipeline failed for ${env.JOB_NAME} #${env.BUILD_NUMBER}. Check the stage logs above (including SonarQube or Dockerfile requirements)."
        }
    }
}
