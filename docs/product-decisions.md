# Product decisions

**Who it's for:** a family looking after one baby: parents, grandparents and anyone else who helps, on whatever phone they have.

## 1. The first tap saves the time

**Choice:** tapping Milk or Diaper saves an entry straight away, then asks for the amount.

| Option | Why not |
|---|---|
| Fill in a form, then save | If the baby cries halfway, nothing is saved |
| Save only the time | The amount is what makes the log useful |
| **Save the time, then ask** | Chosen: walking away loses nothing |

An entry without its details waits under "To finish". It isn't counted in the day's milk, so the total never includes a guess. For the next milk time, the baby's usual bottle size stands in until someone adds the real one.

**Trade-off:** a mis-tap also saves. Undo is one tap away.

## 2. A web page that works on every phone

**Choice:** a page on the Home Screen, with large buttons.

| Option | Why not |
|---|---|
| iPhone widget or Back Tap | Quick, but iPhone only |
| Voice | When tried, the phone misheard it and offered to set an alarm |
| NFC stickers | You have to buy them, and you still need a screen for the amount |
| Telegram bot | Everyone would need Telegram, and a chat is a poor place to see the day |
| **Web page** | Chosen: a link works on iPhone and Android, with nothing to install |

The live page also has links that open straight at Milk, Diaper or Sleep. A sticker or shortcut could use them later.

**Trade-off:** opening a page is slower than pressing a button on the lock screen.

## 3. Forecasts from the baby's own days

**Choice:** once there are enough entries, the next milk and sleep come from the baby's recent gaps. Before that, the app uses starting guesses and typical ranges for that age.

- The next milk depends on the size of the last bottle.
- The next nap stays within the usual time awake for that age.
- The page says "Soon" or "Now" beside a time, because one exact minute would look more certain than it is.

**Trade-off:** a sudden change, such as an illness or a growth spurt, takes a few days to show.

## 4. Don't alarm people over missing data

If nobody logged last night's sleep, a daily total would look dangerously low. The page asks for last night instead of showing a red number. A nap that seems to run for hours gets "Still asleep?", because someone probably forgot to tap Awake.

## 5. Help people stop logging

Most trackers want to be used forever. This one asks whether you still need to log diapers from 12 months, milk from 13 and sleep from 24. Keep or Stop is one tap, and it can be undone.

## 6. Keep a child's records closed

**Choice:** in the live app, nothing can be read without the family code or an approved Google account. The database enforces this, not only the page. The baby's name and birthday are stored behind the same lock, so they aren't in the page's code.

**Trade-off:** each new phone needs the code once.

## Known gaps

- The live app has been tested in phone-sized browsers, but not yet on a wide range of real phones.
- It tracks milk, sleep and diapers only. There's no food or breastfeeding log.
- There are no reminders.
