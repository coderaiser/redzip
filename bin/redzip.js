#!/usr/bin/env node

import process from 'node:process';
import {run} from '../lib/cli/run/index.js';

await run(process.argv.slice(2));
