import type { LabCase } from './lab-engine.js';

/*
 * Account Lockdown (Week 4 Day 3, "Securing developer accounts"). Each case is a fictional
 * developer's accounts and secrets. The learner rates how urgent each one is (some are already
 * fine), picks the fix that really closes the risk, and says what someone could do with it. Once
 * they are under way an alert lands, and they build the response plan in order. Every person,
 * account, key and code here is invented; nothing is a real secret.
 */

export type Urgency = 'now' | 'soon' | 'fine';

export const URGENCY_LABELS: Record<Urgency, string> = {
  now: 'Fix now',
  soon: 'Fix this week',
  fine: 'Fine as it is',
};

/** A fix: the one that closes the risk, one that only looks like it does, or one that harms. */
export interface Fix {
  readonly text: string;
  readonly verdict: 'best' | 'weak' | 'harmful';
  readonly why: string;
}

export interface AccountItem {
  readonly id: string;
  /** What kind of account or secret it is, e.g. "Email" or "Access token". */
  readonly area: string;
  readonly title: string;
  readonly facts: readonly string[];
  readonly urgency: Urgency;
  /** What someone could do with it (or why it is already fine), for the debrief and the Scorer. */
  readonly consequence: string;
  readonly fixes: readonly Fix[];
}

/** A step of the alert response: the first thing to do, a step that is needed, or a wrong one. */
export interface AlertStep {
  readonly text: string;
  readonly role: 'first' | 'needed' | 'wrong';
  readonly why: string;
}

export interface LockdownCase extends LabCase {
  readonly developer: string;
  readonly project: string;
  readonly items: readonly AccountItem[];
  readonly alert: {
    readonly title: string;
    readonly detail: string;
    readonly steps: readonly AlertStep[];
  };
}

/** Items rated before the alert lands. */
export const ALERT_AFTER_RATINGS = 3;

const fix = (verdict: Fix['verdict'], text: string, why: string): Fix => ({ text, verdict, why });
const step = (role: AlertStep['role'], text: string, why: string): AlertStep => ({
  text,
  role,
  why,
});

const lockdownCase = (base: Omit<LockdownCase, 'answerKey' | 'twist'>): LockdownCase => ({
  ...base,
  twist: `An alert just arrived: “${base.alert.title}” Open it at the top of the list and plan the response, step by step, in order.`,
  answerKey: [
    `Accounts of ${base.developer} (${base.project}):`,
    ...base.items.map(
      (item) =>
        `- ${item.area}: ${item.title}. Urgency: ${URGENCY_LABELS[item.urgency].toUpperCase()}. Best fix: "${item.fixes.find((f) => f.verdict === 'best')!.text}". ${item.consequence}`,
    ),
    `Items that are already fine: ${
      base.items
        .filter((item) => item.urgency === 'fine')
        .map((item) => item.area)
        .join(', ') || 'none'
    }. Rating them urgent, or choosing a change for them, is a false alarm.`,
    `The alert (the twist): ${base.alert.title}`,
    `- First step: ${base.alert.steps.find((s) => s.role === 'first')!.text}`,
    ...base.alert.steps.filter((s) => s.role === 'needed').map((s) => `- Also needed: ${s.text}`),
    ...base.alert.steps
      .filter((s) => s.role === 'wrong')
      .map((s) => `- Wrong: ${s.text}. ${s.why}`),
    'Deleting a secret without revoking or rotating it does not close the risk: it is still in history, chats and copies.',
  ].join('\n'),
});

export const LOCKDOWN_CASES: readonly LockdownCase[] = [
  lockdownCase({
    id: 'priya-habits',
    tier: 1,
    title: 'Priya’s habit tracker',
    brief:
      'Priya builds a habit tracker on her own. Go through her accounts: how urgent is each one, and what is the right fix? Some are already fine.',
    developer: 'Priya',
    project: 'a habit tracker',
    items: [
      {
        id: 'email',
        area: 'Email',
        title: 'Personal email, the reset address for every other account',
        facts: [
          'Password: the same one she used on a cooking forum that was breached last year',
          'Two-factor sign-in: off',
        ],
        urgency: 'now',
        consequence:
          'Whoever has the forum’s leaked password can sign in, then reset the password of every account that sends resets here.',
        fixes: [
          fix(
            'weak',
            'Add a number to the end of the old password',
            'Attackers try simple variations of leaked passwords first.',
          ),
          fix(
            'best',
            'Set a new, unique password from a password manager and turn on an authenticator app or a passkey',
            'A unique password stops the reuse, and a second factor stops a stolen password on its own.',
          ),
          fix(
            'weak',
            'Turn on text-message codes and keep the same password',
            'Better than nothing, but the leaked password stays in use and text codes can be redirected.',
          ),
        ],
      },
      {
        id: 'code-host',
        area: 'Code hosting',
        title: 'Her code hosting account',
        facts: [
          'Two-factor sign-in: authenticator app',
          'Recovery codes: printed, in a drawer at home',
        ],
        urgency: 'fine',
        consequence:
          'Already well set up: an authenticator app plus recovery codes kept offline, away from her computer.',
        fixes: [
          fix(
            'harmful',
            'Move the recovery codes into a notes file in the project folder so they are handy',
            'Files in a project folder get committed, synced and shared. The codes bypass two-factor sign-in.',
          ),
          fix(
            'weak',
            'Switch to text-message codes so she does not need the app',
            'Text codes are weaker than an authenticator app.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
        ],
      },
      {
        id: 'token',
        area: 'Access token',
        title: 'Token named “deploy”, used by her hosting service',
        facts: [
          'Access: every repository, read and write',
          'Expiry: never',
          'Only needs to read one repository',
        ],
        urgency: 'soon',
        consequence:
          'If the hosting service or the token leaks, someone can read and change every repository she has, for ever.',
        fixes: [
          fix(
            'best',
            'Replace it with a token for that one repository, read-only, that expires',
            'A narrow, expiring token limits what a leak can reach, and for how long.',
          ),
          fix(
            'weak',
            'Rename it so it is clear what it is for',
            'A clear name helps, but the token can still do everything, for ever.',
          ),
          fix(
            'harmful',
            'Paste it into the README so the setup is documented',
            'Anyone who can read the repository then has the token.',
          ),
        ],
      },
      {
        id: 'repo',
        area: 'Repository',
        title: '“habit-app”',
        facts: ['Private', '.env is listed in .gitignore', 'No secrets anywhere in its history'],
        urgency: 'fine',
        consequence: 'Private, with secrets kept out of the code and out of the history.',
        fixes: [
          fix(
            'weak',
            'Make it public right away to show it off',
            'Going public is a choice to make after checking history, issues and collaborators, not on a whim.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'harmful',
            'Commit the .env file so the settings are backed up',
            'That puts every secret in the history, where deleting it later does not remove it.',
          ),
        ],
      },
      {
        id: 'old-laptop',
        area: 'Device',
        title: 'The laptop she sold last month',
        facts: ['Still signed in to her email and her code hosting account', 'Not wiped'],
        urgency: 'now',
        consequence:
          'The buyer can open her email and her code, and reset any other account from that email.',
        fixes: [
          fix(
            'weak',
            'Message the buyer and ask them to sign out',
            'She cannot check that they did, and the sessions stay valid meanwhile.',
          ),
          fix(
            'weak',
            'Do nothing: the buyer has probably reset it',
            'Probably is not a plan for an open session on her email.',
          ),
          fix(
            'best',
            'Sign out all other sessions from each account’s security page, and change those passwords',
            'Ending the sessions from her side works whatever the buyer does.',
          ),
        ],
      },
      {
        id: 'ai-chat',
        area: 'AI tool',
        title: 'A chat where she asked an AI to explain an error',
        facts: ['She pasted only the error message', 'No keys, passwords or file contents'],
        urgency: 'fine',
        consequence: 'An error message with no secrets in it is safe to share.',
        fixes: [
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'harmful',
            'Next time, paste the whole .env so the AI has more context',
            'That hands every secret in the file to a third party.',
          ),
          fix(
            'weak',
            'Delete her AI account to be safe',
            'Nothing secret was shared, so this loses a useful tool for no gain.',
          ),
        ],
      },
    ],
    alert: {
      title: 'Code hosting: a new sign-in to your account from a device in another country.',
      detail:
        'The email arrived at 02:14. Priya was asleep and has never been to that country. The email has a big “Secure your account” button.',
      steps: [
        step(
          'wrong',
          'Click “Secure your account” in the email',
          'Alerts are a favourite phishing trick: go to the real site by typing its address.',
        ),
        step(
          'needed',
          'Check the security log, and look for new tokens, SSH keys and changes to her repositories',
          'This shows what the intruder did and left behind.',
        ),
        step(
          'first',
          'Change her code hosting password from the real site, typed in, and sign out all sessions',
          'Locking the intruder out comes before anything else.',
        ),
        step(
          'wrong',
          'Ignore it: two-factor sign-in is on, so nothing can have happened',
          'A sign-in was recorded. Check it; do not assume.',
        ),
        step(
          'needed',
          'Revoke any token or key she does not recognise, and make a new recovery-code set',
          'Intruders leave a way back in.',
        ),
        step(
          'wrong',
          'Delete her repositories so nothing can be stolen',
          'This destroys her work and does not lock anyone out.',
        ),
      ],
    },
  }),
  lockdownCase({
    id: 'tom-portfolio',
    tier: 1,
    title: 'Tom’s portfolio site',
    brief:
      'Tom’s portfolio is public on his code host, with a contact form that sends email. Check his accounts and secrets, and fix what needs fixing.',
    developer: 'Tom',
    project: 'a public portfolio site',
    items: [
      {
        id: 'mail-key',
        area: 'Repository history',
        title: 'An email-service key in an old commit',
        facts: [
          'Repository “portfolio” is public',
          'Commit 3 added mail.js with the email service’s API key written in it',
          'Commit 4 deleted mail.js',
        ],
        urgency: 'now',
        consequence:
          'Anyone can open commit 3 and send email as Tom’s site: spam, or phishing from his domain, on his bill.',
        fixes: [
          fix(
            'weak',
            'Make the repository private',
            'It was public: the key may already be copied, and copies or forks keep it.',
          ),
          fix(
            'best',
            'Revoke the key at the email service, make a new one and keep it in an environment variable',
            'A revoked key is useless wherever it was copied. The new one never enters the code.',
          ),
          fix(
            'weak',
            'Delete mail.js again in a new commit',
            'It is already deleted. Commit 3 still holds the key.',
          ),
        ],
      },
      {
        id: 'email',
        area: 'Email',
        title: 'Personal email',
        facts: ['Unique password from a password manager', 'Passkey on'],
        urgency: 'fine',
        consequence: 'A unique password and a passkey: already strong.',
        fixes: [
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'weak',
            'Change the password every week',
            'Frequent changes of a strong, unique password add work, not safety.',
          ),
          fix(
            'harmful',
            'Turn the passkey off so he can sign in on any computer',
            'That removes the strongest protection he has.',
          ),
        ],
      },
      {
        id: 'code-host-2fa',
        area: 'Code hosting',
        title: 'Two-factor sign-in on his code host',
        facts: ['Second factor: text-message codes', 'No recovery codes saved'],
        urgency: 'soon',
        consequence:
          'Text codes can be intercepted or moved to another SIM, and without recovery codes he can be locked out.',
        fixes: [
          fix(
            'harmful',
            'Turn two-factor sign-in off so he never gets locked out',
            'Then a password alone opens the account that holds his code.',
          ),
          fix(
            'weak',
            'Keep text codes and add a second phone number',
            'Two weak factors are still weak.',
          ),
          fix(
            'best',
            'Switch to an authenticator app or a passkey, and save recovery codes offline',
            'Stronger than text codes, and the recovery codes stop a lockout.',
          ),
        ],
      },
      {
        id: 'collaborator',
        area: 'Collaborators',
        title: 'A classmate from a finished group project',
        facts: ['Still has write access to “portfolio”', 'The project ended in June'],
        urgency: 'soon',
        consequence:
          'Anyone who no longer needs access is one more account that can be broken into and used to change his site.',
        fixes: [
          fix(
            'best',
            'Remove the classmate’s access now the project is over',
            'Access should end when the need ends.',
          ),
          fix(
            'weak',
            'Ask them not to push anything',
            'A promise does not protect against their account being broken into.',
          ),
          fix(
            'weak',
            'Change his own password',
            'His password is not the problem: their access is.',
          ),
        ],
      },
      {
        id: 'codes-file',
        area: 'Recovery codes',
        title: 'codes.txt on his desktop',
        facts: [
          'Holds the recovery codes for his password manager',
          'The desktop syncs to a cloud drive whose password he reuses',
        ],
        urgency: 'now',
        consequence:
          'Recovery codes skip two-factor sign-in. With the reused password, someone could open the cloud drive and then his password manager.',
        fixes: [
          fix(
            'harmful',
            'Commit them to a private repository as a backup',
            'Repositories get shared and made public, and history keeps them.',
          ),
          fix(
            'best',
            'Print them or keep them in a safe offline place, then delete the file',
            'Offline codes cannot be reached by someone who breaks into an online account.',
          ),
          fix(
            'weak',
            'Rename the file to notes.txt',
            'Hiding the name does not stop someone from opening it.',
          ),
        ],
      },
      {
        id: 'vault',
        area: 'Password manager',
        title: 'His password manager',
        facts: ['Master password: a long passphrase used nowhere else', 'Two-factor sign-in on'],
        urgency: 'fine',
        consequence: 'A long, unique passphrase with a second factor: already strong.',
        fixes: [
          fix(
            'harmful',
            'Save the master password in an email draft in case he forgets it',
            'Then breaking into his email opens every password he has.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'weak',
            'Switch to a shorter passphrase that is easier to type',
            'Shorter is easier to guess.',
          ),
        ],
      },
    ],
    alert: {
      title:
        'Email service: your API key was found in a public repository and has been used to send 2,000 emails.',
      detail:
        'The email service found the key from commit 3. The emails went out in the last hour, and more are going out now.',
      steps: [
        step(
          'needed',
          'Make a new key and keep it in an environment variable, not in the code',
          'The site still needs to send email, safely this time.',
        ),
        step(
          'wrong',
          'Rewrite the history with a force push, and stop there',
          'The key is still valid and already copied. Revoking is what stops it.',
        ),
        step(
          'first',
          'Revoke the leaked key at the email service',
          'Every minute it stays valid, more emails go out.',
        ),
        step(
          'wrong',
          'Wait to see whether more emails go out',
          'They are going out now: waiting makes it worse.',
        ),
        step(
          'needed',
          'Check the service’s log of what was sent, and warn anyone the emails may have reached',
          'People who received phishing in his name should know.',
        ),
        step(
          'wrong',
          'Reply to the alert and ask the service to remove the key for him',
          'Only he can revoke it, and it is needed now.',
        ),
      ],
    },
  }),
  lockdownCase({
    id: 'aisha-shop',
    tier: 2,
    title: 'Aisha’s online shop',
    brief:
      'Aisha runs a small online shop with a database of orders. Two freelancers helped her and have left. Find what is urgent, what can wait and what is fine.',
    developer: 'Aisha',
    project: 'a small online shop',
    items: [
      {
        id: 'db-password',
        area: 'Database',
        title: 'The database admin password in config.js',
        facts: [
          'config.js is committed to the private repository “shop”',
          'Two freelancers who have left still have access to “shop”',
        ],
        urgency: 'now',
        consequence:
          'Anyone who can read the repository, including the two who left, can open every order and customer record.',
        fixes: [
          fix(
            'weak',
            'Delete config.js in a new commit',
            'The password is still in the history and still works.',
          ),
          fix(
            'weak',
            'Ask the freelancers to delete their copies',
            'She cannot check it, and the password still works.',
          ),
          fix(
            'best',
            'Rotate the database password, keep the new one in an environment variable, and remove the freelancers’ access',
            'A changed password makes every copy useless, and their access ends with the work.',
          ),
        ],
      },
      {
        id: 'ci-token',
        area: 'Access token',
        title: 'The token her test runner uses',
        facts: ['Access: the “shop” repository only', 'Expires in 60 days'],
        urgency: 'fine',
        consequence: 'Narrow and expiring: already the right kind of token.',
        fixes: [
          fix(
            'weak',
            'Revoke every token she has, to be safe',
            'That breaks her tests and removes a token that is already well set up.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'harmful',
            'Give it access to all her repositories so she only needs one token',
            'One leak would then reach everything.',
          ),
        ],
      },
      {
        id: 'email-recovery',
        area: 'Email',
        title: 'Her email’s recovery settings',
        facts: [
          'Two-factor sign-in: authenticator app',
          'Recovery address: her old university email, which has been closed',
        ],
        urgency: 'soon',
        consequence:
          'If she loses her phone she cannot get back in; and a closed address can sometimes be registered again by someone else.',
        fixes: [
          fix(
            'best',
            'Change the recovery address to one she controls, and save recovery codes',
            'She keeps a way back in, and nobody else gets one.',
          ),
          fix(
            'harmful',
            'Turn two-factor sign-in off so a lost phone cannot lock her out',
            'That swaps a lockout risk for a break-in risk.',
          ),
          fix(
            'weak',
            'Leave it: two-factor sign-in is on',
            'Two-factor sign-in does not fix a dead recovery address.',
          ),
        ],
      },
      {
        id: 'ai-chat',
        area: 'AI tool',
        title: 'A chat where she pasted all of config.js',
        facts: [
          'She asked an AI tool why the database would not connect',
          'The file holds the admin password',
        ],
        urgency: 'now',
        consequence: 'The password now sits in a third party’s chat history, beyond her control.',
        fixes: [
          fix(
            'weak',
            'Delete the chat and keep the password',
            'Deleting the chat does not prove every copy is gone.',
          ),
          fix(
            'best',
            'Treat the password as leaked: rotate it, then delete the chat',
            'Once a secret has left your hands, changing it is the only sure fix.',
          ),
          fix(
            'weak',
            'Ask the AI to forget the password',
            'Asking does not remove it from logs or history.',
          ),
        ],
      },
      {
        id: 'old-token',
        area: 'Access token',
        title: 'An old token from a tutorial',
        facts: [
          'Access: every repository, including deleting them',
          'Expiry: never',
          'Last used a year ago',
        ],
        urgency: 'soon',
        consequence:
          'An unused token with full rights is pure risk: if it leaks, someone can delete her repositories.',
        fixes: [
          fix(
            'harmful',
            'Keep it in case a tutorial needs it again',
            'An unused, all-powerful token is only a liability.',
          ),
          fix(
            'weak',
            'Narrow it to one repository',
            'Better, but nothing uses it: it should not exist at all.',
          ),
          fix('best', 'Revoke it: nothing uses it any more', 'The safest token is no token.'),
        ],
      },
      {
        id: 'shared-login',
        area: 'Code hosting',
        title: 'One account shared with her cousin',
        facts: [
          'Aisha and her cousin both sign in to the same code hosting account',
          'They share the password over text messages',
        ],
        urgency: 'soon',
        consequence:
          'Nobody can tell who did what, two-factor sign-in cannot work for two people, and she cannot remove her cousin without changing everything.',
        fixes: [
          fix(
            'best',
            'Give her cousin their own account and add them as a collaborator',
            'Each person has their own sign-in and their own access, which can be removed on its own.',
          ),
          fix(
            'weak',
            'Change the shared password every month',
            'Still shared, still sent over text.',
          ),
          fix(
            'weak',
            'Share the password in a chat app instead of a text',
            'The problem is sharing one account, not the app.',
          ),
        ],
      },
    ],
    alert: {
      title: 'Database provider: many failed sign-ins on the admin user from an unknown address.',
      detail:
        'Hundreds of attempts in ten minutes, all on the admin user, all from one address. The attempts are still going on.',
      steps: [
        step(
          'wrong',
          'Do nothing: failed sign-ins mean nobody got in',
          'Some may have succeeded, and the attempts are still going on.',
        ),
        step(
          'needed',
          'Allow connections only from her app’s server, if the provider supports it',
          'Then guessing the password is not enough.',
        ),
        step(
          'first',
          'Rotate the database password and update the app’s environment variable',
          'The current password may be the one they have.',
        ),
        step(
          'wrong',
          'Change the password only in config.js and push',
          'That puts the new password in the history too.',
        ),
        step(
          'needed',
          'Check the logs for successful sign-ins and changed data, and restore from a backup if needed',
          'She needs to know whether anything was read or changed.',
        ),
        step(
          'wrong',
          'Post the attacker’s address on social media',
          'This does nothing to protect her shop or her customers.',
        ),
      ],
    },
  }),
  lockdownCase({
    id: 'ken-game-jam',
    tier: 2,
    title: 'Ken’s game jam team',
    brief:
      'Ken leads a team of six making a game together. The team shares a code hosting organisation and a chat server. Sort out the team’s access.',
    developer: 'Ken',
    project: 'a team game for a game jam',
    items: [
      {
        id: 'owners',
        area: 'Organisation',
        title: 'Roles in the team’s organisation',
        facts: ['Six members', 'All six are owners'],
        urgency: 'soon',
        consequence:
          'Any one of six accounts, if broken into, can delete repositories, remove people and change every setting.',
        fixes: [
          fix('weak', 'Ask everyone to be careful', 'Care does not stop a stolen account.'),
          fix(
            'best',
            'Keep two owners, and make the others members with write access to the repositories they work on',
            'Fewer powerful accounts means fewer ways in.',
          ),
          fix(
            'weak',
            'Remove everyone but Ken',
            'The team cannot work, and one owner is a single point of failure.',
          ),
        ],
      },
      {
        id: 'org-2fa',
        area: 'Organisation',
        title: 'Two-factor sign-in in the organisation',
        facts: ['Not required', 'Two members have it turned off'],
        urgency: 'soon',
        consequence:
          'Those two accounts open with a password alone, and through them, the team’s code.',
        fixes: [
          fix(
            'harmful',
            'Have everyone share one account, so only that one needs two-factor sign-in',
            'Shared accounts hide who did what and spread the password around.',
          ),
          fix(
            'best',
            'Turn on “require two-factor sign-in” for the organisation',
            'Every member is then protected, without relying on reminders.',
          ),
          fix(
            'weak',
            'Email the two members a reminder',
            'A reminder can be ignored; a requirement cannot.',
          ),
        ],
      },
      {
        id: 'env-example',
        area: 'Repository',
        title: '.env.example in the public game repository',
        facts: ['Lists the setting names', 'Every value is a placeholder like your-key-here'],
        urgency: 'fine',
        consequence: 'Placeholders show what is needed without giving anything away.',
        fixes: [
          fix(
            'harmful',
            'Fill in the real keys so setting up is quicker',
            'That publishes the keys to everyone.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'weak',
            'Delete it to be safe',
            'It holds no secrets, and new teammates lose their setup guide.',
          ),
        ],
      },
      {
        id: 'bot-token',
        area: 'Chat bot',
        title: 'The game’s chat-bot token',
        facts: [
          'Posted in the team chat channel to help someone set up',
          'The channel has 40 people, some outside the team',
        ],
        urgency: 'now',
        consequence:
          'Anyone in the channel can control the bot: post as it, read what it reads, or get the bot banned.',
        fixes: [
          fix(
            'best',
            'Reset the token, keep the new one in an environment variable, then delete the message',
            'Resetting makes the posted token useless; deleting the message alone does not.',
          ),
          fix('weak', 'Delete the message', 'Forty people may already have seen or copied it.'),
          fix(
            'weak',
            'Ask people not to use it',
            'The token still works for anyone who ignores the request.',
          ),
        ],
      },
      {
        id: 'ken-email',
        area: 'Email',
        title: 'Ken’s email',
        facts: ['Unique password', 'Authenticator app', 'Recovery codes in his password manager'],
        urgency: 'fine',
        consequence: 'Already well protected.',
        fixes: [
          fix(
            'weak',
            'Add text-message codes as well',
            'This adds a weaker way in, not a stronger one.',
          ),
          fix(
            'harmful',
            'Share his email login with the team so they can reset things',
            'That puts the key to all his accounts in five more places.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
        ],
      },
      {
        id: 'deploy-key',
        area: 'Server key',
        title: 'The deploy key on the build server',
        facts: [
          'An SSH key with write access to the game repository',
          'The server only ever downloads the code',
        ],
        urgency: 'soon',
        consequence:
          'If the build server is broken into, the attacker can change the game’s code, not just read it.',
        fixes: [
          fix(
            'harmful',
            'Use Ken’s personal SSH key on the server instead',
            'Then a break-in on the server reaches everything Ken can reach.',
          ),
          fix(
            'best',
            'Replace it with a read-only deploy key',
            'The server gets exactly what it needs and nothing more.',
          ),
          fix(
            'weak',
            'Add a passphrase to the key and keep write access',
            'The server needs the passphrase to use it, so a break-in gets it too.',
          ),
        ],
      },
    ],
    alert: {
      title: 'A teammate’s laptop was stolen at the airport.',
      detail:
        'Sam was signed in to the code host and the team chat, and had the game repository cloned with a local .env file.',
      steps: [
        step(
          'wrong',
          'Wait for the police to find the laptop',
          'The sessions stay open while you wait.',
        ),
        step(
          'first',
          'Have Sam sign out all sessions and revoke the laptop’s SSH keys and tokens, from another device',
          'This shuts the doors the laptop has open.',
        ),
        step(
          'needed',
          'Rotate every secret that was in Sam’s local .env file',
          'The thief has a copy of the file.',
        ),
        step(
          'wrong',
          'Delete the repository and start again',
          'This loses the team’s work and does not close Sam’s sessions.',
        ),
        step(
          'needed',
          'Check the repositories and the organisation’s audit log for changes since the theft',
          'This shows whether the laptop was used.',
        ),
        step(
          'wrong',
          'Remove Sam from the team for good',
          'Sam did nothing wrong. Sam’s old sessions and keys are the problem.',
        ),
      ],
    },
  }),
  lockdownCase({
    id: 'lena-freelance',
    tier: 3,
    title: 'Lena’s freelance work',
    brief:
      'Lena builds websites for clients. Her accounts mix her own work with clients’. Decide what is urgent, what can wait and what is fine.',
    developer: 'Lena',
    project: 'freelance websites for clients',
    items: [
      {
        id: 'client-cloud',
        area: 'Client cloud key',
        title: 'An admin key for a past client’s cloud account',
        facts: [
          'Saved on her laptop, made two years ago',
          'Full admin rights',
          'The project finished last year',
        ],
        urgency: 'now',
        consequence:
          'A break-in on her laptop gives full control of the client’s cloud account, and its bill.',
        fixes: [
          fix(
            'weak',
            'Delete the file from her laptop',
            'The key still works, and backups may still hold it.',
          ),
          fix('weak', 'Rotate the key and keep the new one', 'She no longer needs access at all.'),
          fix(
            'best',
            'Ask the client to delete the key and remove her access, since the work is done',
            'Access should end with the work, from the client’s side.',
          ),
        ],
      },
      {
        id: 'shared-vault',
        area: 'Password manager',
        title: 'A vault she shares with one client',
        facts: ['Holds the client’s logins', 'Also holds her personal email password'],
        urgency: 'soon',
        consequence: 'The client, and anyone who breaks into their account, can open her email.',
        fixes: [
          fix(
            'best',
            'Move her personal logins out of the shared vault, and change her email password',
            'Shared vaults should hold only shared things. Changing the password ends the exposure.',
          ),
          fix(
            'harmful',
            'Share the whole vault with all her clients, to keep things simple',
            'Every client could then open every other client’s logins.',
          ),
          fix(
            'weak',
            'Rename the entry so it is not obvious',
            'Anyone who opens it still has her password.',
          ),
        ],
      },
      {
        id: 'email',
        area: 'Email',
        title: 'Her email',
        facts: ['Passkey', 'Recovery codes in a fire safe'],
        urgency: 'fine',
        consequence: 'A passkey and offline recovery codes: already strong.',
        fixes: [
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix('weak', 'Add text-message codes too', 'That adds a weaker way in.'),
          fix(
            'harmful',
            'Photograph the recovery codes into her cloud photos as a backup',
            'Cloud photos are an online account: the codes are no longer offline.',
          ),
        ],
      },
      {
        id: 'library-repo',
        area: 'Repository',
        title: 'Her public helper library',
        facts: [
          'Public on purpose: open source',
          'Secret scanning is on and has found nothing',
          'No settings files in its history',
        ],
        urgency: 'fine',
        consequence: 'Public by choice, and checked: nothing to fix.',
        fixes: [
          fix(
            'weak',
            'Make it private to be safe',
            'It is meant to be public, and nothing in it is secret.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'weak',
            'Delete its history and start a new one',
            'There is nothing in it to remove, and contributors lose their work.',
          ),
        ],
      },
      {
        id: 'script-token',
        area: 'Access token',
        title: 'The token her upload script uses',
        facts: ['Access: one client repository', 'Expires in 7 days'],
        urgency: 'fine',
        consequence: 'Narrow and short-lived: exactly right.',
        fixes: [
          fix(
            'harmful',
            'Make it never expire so the script never breaks',
            'A token that lasts for ever is a leak that lasts for ever.',
          ),
          fix(
            'weak',
            'Revoke it and do the uploads by hand',
            'It is already safe; this adds work for no gain.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
        ],
      },
      {
        id: 'registrar',
        area: 'Domain registrar',
        title: 'The registrar account that holds a client’s domain',
        facts: [
          'Password reused from 2015',
          'Two-factor sign-in: off',
          'The domain is in Lena’s account, not the client’s',
        ],
        urgency: 'now',
        consequence:
          'Whoever gets in can point the client’s website and email anywhere, or let the domain go.',
        fixes: [
          fix(
            'best',
            'Give it a unique password, turn on two-factor sign-in, and move the domain to the client’s own account',
            'That closes the weak sign-in, and the client owns what is theirs.',
          ),
          fix(
            'weak',
            'Turn on automatic renewal',
            'Useful, but the account is still open to a reused password.',
          ),
          fix(
            'weak',
            'Change the password only',
            'Better, but still no second factor, and still not the client’s.',
          ),
        ],
      },
      {
        id: 'code-host-2fa',
        area: 'Code hosting',
        title: 'Her code hosting account',
        facts: ['Two-factor sign-in: text-message codes', 'Holds every client’s repository'],
        urgency: 'soon',
        consequence:
          'One account holds every client’s code, and text codes are the weakest second factor.',
        fixes: [
          fix('weak', 'Add a backup phone number', 'Still text codes.'),
          fix(
            'best',
            'Switch to a passkey or an authenticator app, and save recovery codes offline',
            'A stronger second factor, and a safe way back in.',
          ),
          fix(
            'harmful',
            'Turn off two-factor sign-in because the texts are annoying',
            'Then her password alone opens every client’s code.',
          ),
        ],
      },
    ],
    alert: {
      title: 'A text message: “Your code is 482913. Reply with it to verify your account.”',
      detail:
        'The text claims to be from her code host. Lena did not try to sign in. The code really did come from the code host.',
      steps: [
        step(
          'wrong',
          'Reply with the code so the account is verified',
          'That hands the second factor to whoever has her password.',
        ),
        step(
          'first',
          'Share the code with nobody, and change her code hosting password from the real site at once',
          'A real code she did not ask for means someone has her password.',
        ),
        step(
          'needed',
          'Check the sign-in history and sessions, and sign out any she does not recognise',
          'In case they got in some other way.',
        ),
        step(
          'wrong',
          'Ignore it: a code alone is useless',
          'The code is only half; someone has the other half, her password.',
        ),
        step(
          'needed',
          'Switch from text codes to a passkey or an authenticator app',
          'Text codes are what the attacker is trying to trick out of her.',
        ),
        step(
          'wrong',
          'Turn off two-factor sign-in so the texts stop',
          'That would let the attacker straight in.',
        ),
      ],
    },
  }),
  lockdownCase({
    id: 'omar-open-source',
    tier: 3,
    title: 'Omar makes a repository public',
    brief:
      'Omar’s startup wants to make its main repository public as open source. Check everything before it goes public. Some things are fine; some would be a disaster.',
    developer: 'Omar',
    project: 'a startup’s main repository, about to become public',
    items: [
      {
        id: 'test-key',
        area: 'Repository history',
        title: 'A payment test key in an old commit',
        facts: [
          'Commit 12, eight months ago, has the payment service’s test key',
          'The key is still active',
          'Test keys cannot move real money',
        ],
        urgency: 'soon',
        consequence:
          'Once public, anyone can use it to read and fill the test account: no money lost, but test data exposed and spam made in his name.',
        fixes: [
          fix(
            'weak',
            'Ignore it: it is only a test key',
            'It still opens the test account, and it trains a bad habit.',
          ),
          fix(
            'best',
            'Revoke the test key and make a new one, before going public',
            'Revoked, it is harmless in the history.',
          ),
          fix(
            'weak',
            'Rewrite the history to remove it, and keep the key',
            'Copies made before the rewrite still work.',
          ),
        ],
      },
      {
        id: 'issue-data',
        area: 'Issues',
        title: 'Issue #7',
        facts: [
          'A support case pasted in full',
          'Includes a customer’s name, email address and order number',
        ],
        urgency: 'now',
        consequence:
          'Going public would publish a customer’s personal details, which breaks their trust and privacy law.',
        fixes: [
          fix('weak', 'Close the issue', 'Closed issues are still public in a public repository.'),
          fix(
            'best',
            'Remove the personal details from the issue, and its edit history, before going public',
            'Then there is nothing personal left to publish.',
          ),
          fix('weak', 'Lock the issue so nobody can comment', 'Locked issues can still be read.'),
        ],
      },
      {
        id: 'collaborators',
        area: 'Collaborators',
        title: 'Who can change the repository',
        facts: ['Three people, all current staff', 'Two-factor sign-in required for all'],
        urgency: 'fine',
        consequence: 'Only current staff, all with two-factor sign-in: right.',
        fixes: [
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'harmful',
            'Make every contributor an admin to welcome them',
            'Public contributors should suggest changes, not control the repository.',
          ),
          fix('weak', 'Remove everyone but Omar', 'Staff could no longer work.'),
        ],
      },
      {
        id: 'prod-env',
        area: 'Secrets',
        title: 'Production settings',
        facts: ['Kept in the hosting service’s secret settings', 'Never in the repository'],
        urgency: 'fine',
        consequence: 'Secrets live outside the code: nothing in the repository to leak.',
        fixes: [
          fix(
            'weak',
            'Copy them into a private repository as a backup',
            'That makes a second place to leak from.',
          ),
          fix('best', 'Leave it as it is', 'Nothing here needs changing.'),
          fix(
            'harmful',
            'Add a .env file to the repository so new contributors can run the app',
            'That would publish every production secret.',
          ),
        ],
      },
      {
        id: 'deploy-token',
        area: 'Access token',
        title: 'The token used for deploys',
        facts: [
          'Access: every repository, admin rights',
          'Expiry: never',
          'Belongs to Omar’s personal account',
        ],
        urgency: 'soon',
        consequence:
          'A leak gives admin over every repository, for ever, and it stops working if Omar leaves.',
        fixes: [
          fix(
            'harmful',
            'Put it in the README so new staff can deploy',
            'In a public repository, that is publishing it.',
          ),
          fix('weak', 'Write down when it was made', 'A note does not limit what it can do.'),
          fix(
            'best',
            'Replace it with a token for this one repository, with only deploy rights and an expiry',
            'A narrow, expiring token limits any leak.',
          ),
        ],
      },
      {
        id: 'codes-file',
        area: 'Recovery codes',
        title: 'codes.txt in the project folder',
        facts: ['Holds Omar’s email recovery codes', 'Not listed in .gitignore'],
        urgency: 'now',
        consequence:
          'Recovery codes skip two-factor sign-in. If the file is committed, going public hands over his email, and every reset that goes to it.',
        fixes: [
          fix(
            'weak',
            'Add codes.txt to .gitignore',
            'If it was ever committed, the history still has it.',
          ),
          fix(
            'best',
            'Check whether it was ever committed, make new codes, and keep them offline outside the project',
            'New codes make any copy useless, and offline codes stay out of the code.',
          ),
          fix(
            'harmful',
            'Leave it: nobody looks in project folders',
            'Public repositories are scanned by bots within minutes.',
          ),
        ],
      },
    ],
    alert: {
      title:
        'Secret scanning, an hour after going public: “Possible cloud access key in commit 3.”',
      detail:
        'A key nobody remembered, from the very first week. The repository has been public for an hour.',
      steps: [
        step(
          'wrong',
          'Make the repository private again and treat it as fixed',
          'It was public for an hour: assume the key was copied.',
        ),
        step(
          'needed',
          'Check the cloud account’s activity log for anything done with the key',
          'Bots use leaked cloud keys within minutes, often to run up a bill.',
        ),
        step(
          'wrong',
          'Close the alert as a false alarm without checking',
          'Checking takes a minute; a used key can cost thousands.',
        ),
        step(
          'first',
          'Deactivate the key at the cloud provider at once',
          'A deactivated key is useless to whoever copied it.',
        ),
        step(
          'needed',
          'Make a new key with only the rights needed, and keep it outside the code',
          'Narrow, and never in the repository.',
        ),
        step(
          'wrong',
          'Rewrite the history to remove the commit, and stop there',
          'The key still works for anyone who copied it.',
        ),
      ],
    },
  }),
];
