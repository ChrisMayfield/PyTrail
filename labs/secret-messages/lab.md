---
title: Secret messages
after: chars
difficulty: advanced
card: Encrypt messages, decrypt them, and find the key to a message that isn't yours.
---

More than 2,000 years ago, Julius Caesar sent secret messages by replacing each letter with the letter 3 places later in the alphabet: A becomes D, B becomes E, and so on.
At the end, the alphabet starts over, so X becomes A.
Anyone who knows the number, which is called the **key**, can shift the letters back.

Changing a message so that other people can't read the words is called **encrypting**, and changing the message back is called **decrypting**.
In this lab, you will write functions that do both, and one that finds the key to somebody else's message.
(Real encryption today is much stronger.
Part 4 shows how easy this kind is to break.)

The file `cipher.py` already has the definition and docstring of each function.
The file `test_cipher.py` has some tests.
Each part below explains one of those tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Shift one letter

`shift_letter(ch, key)` returns the character that is `key` places after `ch` in the alphabet, starting over after Z.
A capital letter stays a capital letter, and a lowercase letter stays lowercase.
If `ch` is not a letter, such as a space or a comma, return the same character.

```python
assert shift_letter("y", 3) == "b"
```

After `y` comes `z`, then `a`, and then `b`.
You can assume that every letter is one of the 26 in the English alphabet.
The key can be any integer.
A negative key goes the other way, so `shift_letter("b", -3)` is `"y"`.

## Part 2: Encrypt a message

`encrypt(message, key)` returns a new string, with every letter of the message shifted by the key.

```python
assert encrypt("Hello, World!", 3) == "Khoor, Zruog!"
```

The comma, the space, and the exclamation point stay the same, and so do the capital letters.

## Part 3: Decrypt a message

`decrypt(message, key)` returns the original message, given an encrypted message and the key that was used to encrypt it.

```python
assert decrypt("Khoor, Zruog!", 3) == "Hello, World!"
```

This function can be very short, if you think about what the function has in common with `encrypt`.

## Part 4: Find the key

There are only 26 different keys, from 0 to 25, so a computer can try them all.
If you can guess a word that is in the message, you know which key is the right one.

`find_key(message, word)` returns the smallest key, from 0 to 25, for which the decrypted message contains the word.
If there is no such key, return `-1`.
The word has to match exactly, including any capital letters, but can be part of a longer word.

The `in` operator can look for a whole word, not only for one letter: `"oak" in "an old oak tree"` is `True`.

```python
assert find_key("Wood wo kd dro yvn yku dboo.", "oak") == 10
```

With the key 10, the decrypted message is "Meet me at the old oak tree."

After the tests pass, click **Run**, and then use your functions in the shell to read this message, which contains the word "trail":

```text
Yheehp max mktbe, hgx exoxe tm t mbfx.
```

## Part 5: Test the edge cases

The tests that came with this lab leave out some edge cases.
Add these three test functions to the end of `test_cipher.py`:

- `test_encrypt_empty` checks what happens when the message is an empty string.
- `test_encrypt_large_key` checks a key that is greater than 26.
- `test_decrypt_undoes_encrypt` encrypts a message of your choice, decrypts the result with the same key, and checks that the message is the same as before.

Good tests find mistakes.
To see whether yours do, change `cipher.py` so that one of the functions is wrong, and make sure that a test fails.
Then change the function back.

## Write your own tests

Here are some other cases to think about.
Write a test for each one that could go wrong in your program:

- What if the message has digits, or no letters at all?
- What if the key is 0?
  What if a whole message has a negative key?
- What if a message is shifted past the end of the alphabet, such as "XYZ xyz"?
- What if the word is in the message for more than one key?
  Try a short word, such as "a".
