import { JokelboardClient } from '@yeetgodpro1324/jokelboard-ts';

const client = new JokelboardClient({ token: process.env.JOKELBOARD_TOKEN! });

const BOARD_ID = 'board-abc123';

// List all boards
const boards = await client.listBoards();
console.log(boards.map(b => b.name));

// Fetch a board
const board = await client.getBoard(BOARD_ID);
const firstList = board.data.lists[0];

// Create a card
const card = await client.createCard(BOARD_ID, firstList.id, 'Fix login redirect', {
  categoryId: 'P1',
  description: 'Users on mobile are sent to the wrong domain.',
  labels: [{ name: 'bug', color: '#ff5e5e' }],
});

console.log(`Created card: ${card.ticket} (${card.id})`);

// Set custom field values
await client.updateCard(BOARD_ID, card.id, {
  fieldValues: { 'owner-team': 'platform', 'discord-id': '1234567890' },
});

// Add a comment
await client.addComment(BOARD_ID, card.id, 'Assigned to the platform team.');

// Move to another list
const doneList = board.data.lists.find(l => l.title === 'Done');
if (doneList) {
  await client.moveCard(BOARD_ID, card.id, doneList.id);
}

// Get the shareable link
const url = await client.getCardLink(BOARD_ID, card.id);
console.log(`Card URL: ${url}`);

// Vault (soft-delete) and restore
await client.vaultCard(BOARD_ID, card.id);
await client.restoreCard(BOARD_ID, card.id, { toListId: firstList.id });

// Read-modify-write: patchCard handles revisions and retries conflicts
await client.patchCard(BOARD_ID, card.id, current => ({ title: `${current.title} (updated)` }));

// Plugin API
const pluginBoard = await client.plugin.getBoard(BOARD_ID);
const firstCard = pluginBoard.lists[0]?.cards[0];
const firstItem = firstCard?.checklist?.items[0];
if (firstCard && firstItem?.id) {
  await client.plugin.toggleChecklistItem(BOARD_ID, firstCard.id, firstItem.id);
}
