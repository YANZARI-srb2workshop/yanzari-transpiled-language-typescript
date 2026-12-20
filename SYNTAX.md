# Syntax

This is the language's syntax. \
I was inspired by C++.

I styled it in a way that's similar to C++, but it also incorporates elements of Python, Java, and Lua (obviously).

## Variables

Variables are the most important part of the language, \
as they can hold values ​​such as tables, text, numbers, or even complex structures.

### Definition

#### Integer

```ytl
	int var_name = 0
```

SRB2 blua limits to int32.

```ytl
	int64 var_name = 0
```

In SRB2 Lua (or 32-bit Lua), it creates two 32-bit integers.

#### Float

```ytl
	float var_name = 0.0
```

In SRB2 Lua, it’s not a true float; it’s a fixed-point number.
To check whether it’s a fixed-point number or a float:

```ytl
	var_name.isFloat()
```

`isFloat()` returns true or false,
depending on whether it is an actual float or not.

#### String

```ytl
	char[] var_name = ""
```

But be careful: do not include the null byte (byte 0) at the end. \
To get only the bytes of the string, use this:

```ytl
	byte[] var_name = ""
```

### Boolean

for false:

```ytl
	bool var_name = 0
```

for true:

```ytl
	bool var_name = 1
```

### Dictionary

```ytl
	dict var_name = {}
```

if you want it with content inside:

```ytl
	dict var_name = {
		key: value
	}
```

`key` must be:

- not `null`
- not `undefined`
- not `never`
- not `void`

`value` can be anything.

### Array

```ytl
	value[] var_name = []
```

`value` must be:

- not `null`
- not `undefined`
- not `never`
- not `void`

### Usage

```ytl
	var_name = value
```

## Class

```ytl
class Class_Name {
	int field = 1
	constructor(
		public param: type
	) {
	}
	function fun(param: type) -> boolean {
		return true
	}
}
```

```ytl
class Class_Name extends Super_Class_Name {
	int field
	function fun(param: type) -> boolean {
		super()
		return true
	}
}
```

```ytl
class Class_Name implements Interface_Name {
	int field = 1
	function fun(param: type) -> boolean {
		return true
	}
}
```

```ytl
public class Class_Name {
	protected int field = 1
	private function fun(param: type) -> boolean {
		return true
	}
}
```

### Usage

```ytl
	var_name = new Class_name(params)
```

## Todo

> More of Syntax Documentation
