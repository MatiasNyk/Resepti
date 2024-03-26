const puppeteer = require('puppeteer');

describe('Search and Navigate Test', () => {
  let browser;
  let page;

  beforeAll(async () => {
    browser = await puppeteer.launch();
    page = await browser.newPage();
    await page.goto('localhost:3000');
  });

  afterAll(async () => {
    await browser.close();
  });

  test('Search and Navigate', async () => {
    // Generate 100 random 2-letter combinations
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    const combinations = [];
    for (let i = 0; i < 100; i++) {
      const randomLetters = alphabet[Math.floor(Math.random() * alphabet.length)] + alphabet[Math.floor(Math.random() * alphabet.length)];
      combinations.push(randomLetters);
    }

    let foundResult = false;

    for (const combination of combinations) {
      // Type search query
      await page.type('input[type="search"]', combination);
      await page.waitForTimeout(1000); // wait for search results to load

      // Check if search results are found
      const searchResults = await page.$$('.search-result');
      if (searchResults.length > 0) {
        foundResult = true;
        // Click on a search result
        await searchResults[0].click();
        await page.waitForNavigation();
        
        // Check if navigated to the resepti-page or stayed on index page
        const url = await page.url();
        if (url.includes('/resepti')) {
          // If on resepti-page, try clicking "Katso resepti" button
          const button = await page.$('button:has-text("Katso resepti")');
          if (button) {
            await button.click();
            await page.waitForNavigation();
            // Add further checks or assertions if needed
          }
        }

        break; // Break the loop if a result is found and clicked
      }

      // Clear search bar for the next iteration
      await page.$eval('input[type="search"]', input => input.value = '');
    }

    // Assertion: At least one search result should have been found
    expect(foundResult).toBe(true);
  });
});
