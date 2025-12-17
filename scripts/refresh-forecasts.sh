#!/bin/bash
cd /root/soarcaster
source .env
export WINDY_API_KEY
npm run fetch --workspace=packages/db >> /var/log/soarcaster-forecasts.log 2>&1
