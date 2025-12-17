#!/bin/bash
cd /root/soarcaster
npm run fetch --workspace=packages/db >> /var/log/soarcaster-forecasts.log 2>&1
