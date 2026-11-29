---
layout: post
title:  "You May Not Need Builders Ever"
date:   2016-09-20 13:59:50 +0300
categories: design
author: Vaidas Pilkauskas
---
One of the greatest advantages of using 
the [Builder pattern](http://www.javaworld.com/article/2074938/core-java/too-many-parameters-in-java-methods-part-3-builder-pattern.html) is giving names 
to arguments in languages without support for named parameters. Here's a builder example in Java.

{% highlight java %}
Foo foo = new FooBuilder()
  .withId("abc")
  .withName("Some meaningful name")
  .build();
{% endhighlight %}

A constructor can be used to build the same object, but parameter 
meanings are disguised. In this case, the design also suffers from parameters sharing the 
same type (both are `String`s), which makes it easy 
to accidentally put arguments in the wrong order.

{% highlight java %}
Foo foo = new Foo("abc", "Some meaningful name");
{% endhighlight %}

Some languages (e.g. Scala) let us specify parameters by name. 
Using named parameters is a great way to make the verbose 
Builder pattern obsolete while retaining the same level of readability.

{% highlight scala %}
val foo = Foo(id = "abc", name = "Some meaningful name")
{% endhighlight %}

But what if only some of the parameters need to be specified 
while others can stay as is? Scala supports default parameter values.

{% highlight scala %}
class Foo(id: String, name: String = "Some meaningful name")

val foo = new Foo(id = "abc")
{% endhighlight %}

So if you work with a modern language, consider ditching the verbose 
Builder pattern in favor of your language's features. 

Scala has a `copy` method on case classes which can be used as a replacement 
for a Builder, but I find its name very low-level, and most of the time 
it communicates the wrong message to the reader.

{% highlight scala %}
// BAD: I need a foo with a specific name, but the code 
//      communicates copying
val foo = foo.copy(name = "New Name")

// GOOD: method name communicates intention - reader does not know 
//       how the object is constructed
val foo = aFooWith(name = "New Name")
{% endhighlight %}
