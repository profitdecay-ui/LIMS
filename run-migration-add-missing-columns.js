import('./db-migrations/add-missing-standards-columns.js')
  .then(() => {
    console.log('Migration script completed successfully.');
    process.exit(0);
  })
  .catch(error => {
    console.error('Error during migration:', error);
    process.exit(1);
  });