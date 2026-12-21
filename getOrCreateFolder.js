/**
 * Helper function to create or get a folder
 * @param {Folder} parentFolder - Parent folder
 * @param {string} folderName - Name of the folder to create or find
 * @returns {Folder} - Existing or new folder
 */
function getOrCreateFolder(parentFolder, folderName) {
    const folders = parentFolder.getFoldersByName(folderName);
    if (folders.hasNext()) {
      return folders.next(); // Return the existing folder
    } else {
      return parentFolder.createFolder(folderName); // Create a new folder
    }
}