import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as shlex from '../shlex.js'

describe('shlex.split()', () => {
  // The original test data set was from shellwords, by Hartmut Goebel

  const posixTestcases = [
    ['x', 'x'],
    ['foo bar', 'foo', 'bar'],
    [' foo bar', 'foo', 'bar'],
    [' foo bar ', 'foo', 'bar'],
    ['foo   bar    bla     fasel', 'foo', 'bar', 'bla', 'fasel'],
    ['x y  z              xxxx', 'x', 'y', 'z', 'xxxx'],
    ['\\x bar', 'x', 'bar'],
    ['\\ x bar', ' x', 'bar'],
    ['\\ bar', ' bar'],
    ['foo \\x bar', 'foo', 'x', 'bar'],
    ['foo \\ x bar', 'foo', ' x', 'bar'],
    ['foo \\ bar', 'foo', ' bar'],
    ['foo "bar" bla', 'foo', 'bar', 'bla'],
    ['"foo" "bar" "bla"', 'foo', 'bar', 'bla'],
    ['"foo" bar "bla"', 'foo', 'bar', 'bla'],
    ['"foo" bar bla', 'foo', 'bar', 'bla'],
    ["foo 'bar' bla", 'foo', 'bar', 'bla'],
    ["'foo' 'bar' 'bla'", 'foo', 'bar', 'bla'],
    ["'foo' bar 'bla'", 'foo', 'bar', 'bla'],
    ["'foo' bar bla", 'foo', 'bar', 'bla'],
    ['blurb foo"bar"bar"fasel" baz', 'blurb', 'foobarbarfasel', 'baz'],
    ["blurb foo'bar'bar'fasel' baz", 'blurb', 'foobarbarfasel', 'baz'],
    ['""', ''],
    ["''", ''],
    ['foo "" bar', 'foo', '', 'bar'],
    ["foo '' bar", 'foo', '', 'bar'],
    ['foo "" "" "" bar', 'foo', '', '', '', 'bar'],
    ["foo '' '' '' bar", 'foo', '', '', '', 'bar'],
    ['\\"', '"'],
    ['"\\""', '"'],
    ['"foo\\ bar"', 'foo\\ bar'],
    ['"foo\\\\ bar"', 'foo\\ bar'],
    ['"foo\\\\ bar\\""', 'foo\\ bar"'],
    ['"foo\\\\" bar\\"', 'foo\\', 'bar"'],
    ['"foo\\\\ bar\\" dfadf"', 'foo\\ bar" dfadf'],
    ['"foo\\\\\\ bar\\" dfadf"', 'foo\\\\ bar" dfadf'],
    ['"foo\\\\\\x bar\\" dfadf"', 'foo\\\\x bar" dfadf'],
    ['"foo\\x bar\\" dfadf"', 'foo\\x bar" dfadf'],
    ["\\'", "'"],
    ["'foo\\ bar'", 'foo\\ bar'],
    ["'foo\\\\ bar'", 'foo\\\\ bar'],
    ["\"foo\\\\\\x bar\\\" df'a\\ 'df\"", "foo\\\\x bar\" df'a\\ 'df"],
    ['\\"foo', '"foo'],
    ['\\"foo\\x', '"foox'],
    ['"foo\\x"', 'foo\\x'],
    ['"foo\\ "', 'foo\\ '],
    ['foo\\ xx', 'foo xx'],
    ['foo\\ x\\x', 'foo xx'],
    ['foo\\ x\\x\\"', 'foo xx"'],
    ['"foo\\ x\\x"', 'foo\\ x\\x'],
    ['"foo\\ x\\x\\\\"', 'foo\\ x\\x\\'],
    ['"foo\\ x\\x\\\\""foobar"', 'foo\\ x\\x\\foobar'],
    ["\"foo\\ x\\x\\\\\"\\'\"foobar\"", "foo\\ x\\x\\'foobar"],
    ["\"foo\\ x\\x\\\\\"\\'\"fo'obar\"", "foo\\ x\\x\\'fo'obar"],
    ["\"foo\\ x\\x\\\\\"\\'\"fo'obar\" 'don'\\''t'", "foo\\ x\\x\\'fo'obar", "don't"],
    ["\"foo\\ x\\x\\\\\"\\'\"fo'obar\" 'don'\\''t' \\\\", "foo\\ x\\x\\'fo'obar", "don't", '\\'],
    ["'foo\\ bar'", 'foo\\ bar'],
    ["'foo\\\\ bar'", 'foo\\\\ bar'],
    ['foo\\ bar', 'foo bar'],
    // ["foo#bar\nbaz", "foo", "baz"], // FIXME: Comments are not implemented
    [':-) ;-)', ':-)', ';-)'],
    ['\u00e1\u00e9\u00ed\u00f3\u00fa', '\u00e1\u00e9\u00ed\u00f3\u00fa'],
    ['hello \\\n world', 'hello', 'world'],
    // Escapes in a quoted string must not touch earlier parts of the word
    ["'a\\\\'\"b\"", 'a\\\\b'],
    ['\\\\\\\\"x"', '\\\\x'],
    ["'x\\\\'\"\\\"\"", 'x\\\\"']
  ]

  const ansiCTestcases = [
    ['$\'x\'', 'x'], // non-escaped character
    ['$\\\n\'x\'', 'x'], // line continuation after $
    ['$\'\\a\'', '\x07'], // alert (bell)
    ['$\'\\b\'', '\x08'], // backspace
    ['$\'\\e\'', '\x1b'], // escape character
    ['$\'\\E\'', '\x1b'], // escape character
    ['$\'\\f\'', '\x0c'], // form feed / new page
    ['$\'\\n\'', '\x0a'], // newline
    ['$\'\\r\'', '\x0d'], // carriage return
    ['$\'\\t\'', '\x09'], // horizontal tab
    ['$\'\\v\'', '\x0b'], // vertical tab
    ['$\'\\\\\'', '\\'], // backslash
    ['$\'\\\'\'', '\''], // single quote
    ['$\'\\"\'', '"'], // double quote
    ['$\'\\?\'', '?'], // question mark
    ['$\'\\79\'', '\x07\x39'], // octal + non-octal
    ['$\'\\07\'', '\x07'], // octal, zero prefix
    ['$\'\\777\'', '\xff'], // octal escape wraps to one byte
    ['$\'\\xfx\'', '\x0f\x78'], // hex (one digit) + non-hex
    ['$\'\\xffx\'', '\xff\x78'], // hex (two digits) + non-hex
    ['$\'\\x4E\'', 'N'], // hex escape ending in uppercase E
    ['$\'\\xxx\'', '\\xxx'], // invalid hex
    ['$\'\\u2603\'', '☃'], // unicode character
    ['$\'\\U2603\'', '☃'], // unicode character
    ['$\'\\U0001F600\'', '😀'], // Unicode code point above U+FFFF
    ['$\'\\ca\'', '\x01'], // control-a character
    ['$\'\\cA\'', '\x01'], // control-A character, same as above
    ['$\'\\c@\'', '\x00'], // control-@ character: null
    ['$\'\\c?\'', '\x7f'], // control-? character: del
    ['$\'\\c\\\\\'', '\x1c'], // control-backslash takes both backslashes
    ['$\'\\c\\\\x\'', '\x1cx'],
    ['$\'\\c\\a\'', '\x1ca'], // a single backslash after \c is control-backslash too
    ['$\'\\c\n\'', '\n'], // control-newline is a newline
    ['$\'\\U00110000\'', '\ufffd'], // above U+10FFFF: replacement character
    ['$\'a\\\nb\'', 'a\\\nb'], // backslash-newline is kept, not a line continuation
    ['$\'\\\\x30\'', '\\x30'],
    ['x$\'y\'z', 'xyz'],
    ['"x"$\'y\'"z"', 'xyz'],
    ['$\'x\'"y"$\'z\'', 'xyz'],
    ['x"$\'y\'"z', 'x$\'y\'z'],
    ["'\\n'$'x'", '\\nx'], // single-quoted \n stays as is
    ['"a\\\\\\\\"$\'b\'', 'a\\\\b'],
    ['$\'\\\\\\\\\'"x"', '\\\\x']
  ]

  const localeTestcases = [
    ['$"x"', 'x'], // non-escaped character
    ['$\\\n"x"', 'x'], // line continuation after $
    ['$"\\""', '"'], // escaped quotation mark
    ['$"\\\\"', '\\'], // escaped escape character
    ['$"\\x33"', '\\x33'], // other escape sequences do not work
    ['x$"y"z', 'xyz'],
    ['"x"$"y""z"', 'xyz'],
    ['$"x""y"$"z"', 'xyz'],
    ['x"$"y""z', 'x$yz'],
    ["'\\\\'$\"x\"", '\\\\x']
  ]

  it('should split according to POSIX rules', () => {
    posixTestcases.forEach(function (test) {
      const input = test[0]
      const expected = test.slice(1)

      assert.deepEqual(shlex.split(input), expected)
    })
  })

  it('should split ANSI C strings', () => {
    ansiCTestcases.forEach(function (test) {
      const input = test[0]
      const expected = test.slice(1)

      assert.deepEqual(shlex.split(input), expected)
    })
  })

  it('should split localized strings', () => {
    localeTestcases.forEach(function (test) {
      const input = test[0]
      const expected = test.slice(1)

      assert.deepEqual(shlex.split(input), expected)
    })
  })
})
