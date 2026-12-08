#!/usr/bin/env tsx
import { wscBootstrap } from "./lib/app/bootstrap";



// Execute Core
async function main() {
	await wscBootstrap();

};

main();

