# Infrastructure Compute Tiers

## Tier-1A Edge and Control Plane
`Tier-1A` hosts stateless API gateways, authentication brokers, and lightweight background schedulers. Instances run on general-purpose 4-vCPU nodes with 16 GB RAM and automatic horizontal scaling triggered at 65% CPU utilization across three availability zones.

## Tier-2B High-Throughput Inference and Vector Workloads
`Tier-2B` is the designated compute class for production dense embedding services, local rerankers, and high-IOPS NVMe vector indices. Nodes allocate 16 vCPUs, 64 GB RAM, and one NVIDIA L4 GPU with 24 GB VRAM. Teams requesting more than 4 `Tier-2B` instances in a single region must attach a capacity forecast and monthly cost estimate reviewed by FinOps. Regional failover routes read traffic to the warm standby cluster in `eu-west-1` within 90 seconds.

## Tier-3C Batch Training and Evaluation
`Tier-3C` runs preemptible spot GPU clusters reserved for nightly fine-tuning, hyperparameter sweeps, and offline evaluation suites. Jobs must checkpoint state every 15 minutes because spot nodes can be reclaimed with 2 minutes of notice.
