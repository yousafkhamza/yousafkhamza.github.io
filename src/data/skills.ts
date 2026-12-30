export interface SkillGroup {
  id: string;
  label: string;
  /** my main tools in this area (marked with a dot) */
  daily: string[];
  /** also shipped with */
  also: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    id: "cloud",
    label: "Cloud",
    daily: ["AWS", "EKS", "EC2 & Spot", "IAM", "Lambda", "RDS", "S3"],
    also: ["SQS", "API Gateway", "CloudFront", "Cognito", "AWS Amplify", "EFS", "AWS Organizations", "Azure (AKS, Entra ID)", "GCP (GKE)"],
  },
  {
    id: "containers",
    label: "Containers",
    daily: ["Kubernetes", "Docker", "Helm", "Amazon ECS & Fargate", "Karpenter", "HPA / VPA"],
    also: ["Amazon ECR", "AKS", "GKE", "OpenShift"],
  },
  {
    id: "iac",
    label: "IaC & scripting",
    daily: ["Terraform", "CloudFormation", "Packer", "Bash", "Python"],
    also: ["Ansible", "cfn-lint", "Go (CLI tools)", "TypeScript"],
  },
  {
    id: "cicd",
    label: "CI/CD & GitOps",
    daily: ["GitHub Actions", "Self-hosted runners", "Reusable workflows", "Argo CD", "Jenkins", "Kustomize"],
    also: ["CodeCommit", "GitLab CI", "Bitbucket Pipelines", "Concourse CI", "k6 load tests"],
  },
  {
    id: "security",
    label: "Security & compliance",
    daily: ["OIDC deploy roles", "AWS TEAM (just-in-time access)", "Secrets Manager", "GuardDuty", "Wazuh", "Trivy", "HashiCorp Vault"],
    also: ["IAM Identity Center", "JumpServer PAM", "Checkov", "Snyk", "SonarQube", "PCI DSS", "SOC 2", "ISO 27001"],
  },
  {
    id: "observability",
    label: "Observability",
    daily: ["CloudWatch", "Prometheus", "Grafana", "Loki", "Grafana Alloy"],
    also: ["CloudTrail", "OpenTelemetry", "Fluent Bit", "ELK", "New Relic"],
  },
  {
    id: "ai",
    label: "AI & LLM Ops",
    daily: ["Claude Code", "Agentic AI", "Agent guardrails & hooks", "RAG", "Claude API", "Amazon Bedrock", "Ollama"],
    also: ["AI code review", "Qwen", "Qdrant", "vLLM", "GPU node pools", "SageMaker", "OpenAI / Gemini APIs"],
  },
  {
    id: "network",
    label: "Networking & access",
    daily: ["VPC", "Route 53", "ACM", "AWS WAF", "Site-to-Site VPN", "OpenVPN"],
    also: ["Direct Connect", "NAT Gateway", "Squid proxy", "SSO (Entra ID)"],
  },
  {
    id: "data",
    label: "Data & streaming",
    daily: ["Kinesis", "Data Firehose", "Debezium (CDC)", "Redshift Serverless", "PostgreSQL", "MySQL"],
    also: ["AWS Glue", "Apache Kafka", "MSSQL", "MongoDB", "DynamoDB"],
  },
];
