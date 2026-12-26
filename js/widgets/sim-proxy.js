/* ==========================================================================
   sim-proxy.js — W3 simulator: the Spring AOP proxy call path (lesson 13.4).
   Shows a caller, the proxy (with two aspects) and the target as boxes and steps through one call:
     • CGLIB proxy (Spring Boot default) vs JDK dynamic proxy (spring.aop.proxy-target-class=false)
     • caller injects by interface (OrderOps) or by concrete class (OrderService)
     • place() as a normal or a final method
     • what place() calls inside: nothing, this.audit() (self-invocation) or self.audit() via an injected proxy
     • aspect order: Logging @Order(1) + Metrics @Order(2), or the reverse
     • the target throws IllegalStateException or returns normally
   The model below reproduces Spring AOP's behaviour as observed. Every one of the 96 combinations was run
   for real (RUNS, embedded below) and tests/e2e/sim-proxy.test.js checks the model against each recording.
   Reuse: spec = { type:'sim', name:'proxy', title?, intro?, controls?:[…names], initial?:{…cfg}, presets?:[keys or {label,cfg}] }.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var VERSION = 'Spring Boot 4.2.0 (spring-aop 7.1.0, AspectJ weaver 1.9.27) on Temurin 25.0.5.1, recorded 2026-12-15';
  var CGLIB_CLASS = 'OrderService$$SpringCGLIB$$0';
  var JDK_CLASS = 'jdk.proxy2.$Proxy51';

  /* Recorded runs: key proxy|inject|order|method|call|fail → "outcome | events". Generated from tests/e2e/sim-proxy.runs.txt. */
  var RUNS = {
    "cglib|interface|loggingFirst|plain|none|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "cglib|interface|loggingFirst|plain|none|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "cglib|interface|loggingFirst|plain|this|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "cglib|interface|loggingFirst|plain|this|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "cglib|interface|loggingFirst|plain|self|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "cglib|interface|loggingFirst|plain|self|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "cglib|interface|loggingFirst|final|none|returns": "threw NullPointerException | body:place@proxy",
    "cglib|interface|loggingFirst|final|none|throws": "threw NullPointerException | body:place@proxy",
    "cglib|interface|loggingFirst|final|this|returns": "threw NullPointerException | body:place@proxy Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit",
    "cglib|interface|loggingFirst|final|this|throws": "threw NullPointerException | body:place@proxy Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit",
    "cglib|interface|loggingFirst|final|self|returns": "threw NullPointerException | body:place@proxy",
    "cglib|interface|loggingFirst|final|self|throws": "threw NullPointerException | body:place@proxy",
    "cglib|interface|metricsFirst|plain|none|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "cglib|interface|metricsFirst|plain|none|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "cglib|interface|metricsFirst|plain|this|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "cglib|interface|metricsFirst|plain|this|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "cglib|interface|metricsFirst|plain|self|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "cglib|interface|metricsFirst|plain|self|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "cglib|interface|metricsFirst|final|none|returns": "threw NullPointerException | body:place@proxy",
    "cglib|interface|metricsFirst|final|none|throws": "threw NullPointerException | body:place@proxy",
    "cglib|interface|metricsFirst|final|this|returns": "threw NullPointerException | body:place@proxy Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit",
    "cglib|interface|metricsFirst|final|this|throws": "threw NullPointerException | body:place@proxy Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit",
    "cglib|interface|metricsFirst|final|self|returns": "threw NullPointerException | body:place@proxy",
    "cglib|interface|metricsFirst|final|self|throws": "threw NullPointerException | body:place@proxy",
    "cglib|class|loggingFirst|plain|none|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "cglib|class|loggingFirst|plain|none|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "cglib|class|loggingFirst|plain|this|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "cglib|class|loggingFirst|plain|this|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "cglib|class|loggingFirst|plain|self|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "cglib|class|loggingFirst|plain|self|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "cglib|class|loggingFirst|final|none|returns": "threw NullPointerException | body:place@proxy",
    "cglib|class|loggingFirst|final|none|throws": "threw NullPointerException | body:place@proxy",
    "cglib|class|loggingFirst|final|this|returns": "threw NullPointerException | body:place@proxy Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit",
    "cglib|class|loggingFirst|final|this|throws": "threw NullPointerException | body:place@proxy Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit",
    "cglib|class|loggingFirst|final|self|returns": "threw NullPointerException | body:place@proxy",
    "cglib|class|loggingFirst|final|self|throws": "threw NullPointerException | body:place@proxy",
    "cglib|class|metricsFirst|plain|none|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "cglib|class|metricsFirst|plain|none|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "cglib|class|metricsFirst|plain|this|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "cglib|class|metricsFirst|plain|this|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "cglib|class|metricsFirst|plain|self|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "cglib|class|metricsFirst|plain|self|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "cglib|class|metricsFirst|final|none|returns": "threw NullPointerException | body:place@proxy",
    "cglib|class|metricsFirst|final|none|throws": "threw NullPointerException | body:place@proxy",
    "cglib|class|metricsFirst|final|this|returns": "threw NullPointerException | body:place@proxy Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit",
    "cglib|class|metricsFirst|final|this|throws": "threw NullPointerException | body:place@proxy Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit",
    "cglib|class|metricsFirst|final|self|returns": "threw NullPointerException | body:place@proxy",
    "cglib|class|metricsFirst|final|self|throws": "threw NullPointerException | body:place@proxy",
    "jdk|interface|loggingFirst|plain|none|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "jdk|interface|loggingFirst|plain|none|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "jdk|interface|loggingFirst|plain|this|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "jdk|interface|loggingFirst|plain|this|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "jdk|interface|loggingFirst|plain|self|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "jdk|interface|loggingFirst|plain|self|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "jdk|interface|loggingFirst|final|none|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "jdk|interface|loggingFirst|final|none|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "jdk|interface|loggingFirst|final|this|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "jdk|interface|loggingFirst|final|this|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target body:audit@target inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "jdk|interface|loggingFirst|final|self|returns": "returned ok | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterReturning:place Metrics.after:place Metrics.around<place Logging.afterReturning:place Logging.after:place Logging.around<place",
    "jdk|interface|loggingFirst|final|self|throws": "threw IllegalStateException: out of stock | Logging.around>place Logging.before:place Metrics.around>place Metrics.before:place body:place@target Logging.around>audit Logging.before:audit Metrics.around>audit Metrics.before:audit body:audit@target Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit Logging.afterReturning:audit Logging.after:audit Logging.around<audit inventory.reserve Metrics.afterThrowing:place Metrics.after:place Metrics.around!place Logging.afterThrowing:place Logging.after:place Logging.around!place",
    "jdk|interface|metricsFirst|plain|none|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "jdk|interface|metricsFirst|plain|none|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "jdk|interface|metricsFirst|plain|this|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "jdk|interface|metricsFirst|plain|this|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "jdk|interface|metricsFirst|plain|self|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "jdk|interface|metricsFirst|plain|self|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "jdk|interface|metricsFirst|final|none|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "jdk|interface|metricsFirst|final|none|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "jdk|interface|metricsFirst|final|this|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "jdk|interface|metricsFirst|final|this|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target body:audit@target inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "jdk|interface|metricsFirst|final|self|returns": "returned ok | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterReturning:place Logging.after:place Logging.around<place Metrics.afterReturning:place Metrics.after:place Metrics.around<place",
    "jdk|interface|metricsFirst|final|self|throws": "threw IllegalStateException: out of stock | Metrics.around>place Metrics.before:place Logging.around>place Logging.before:place body:place@target Metrics.around>audit Metrics.before:audit Logging.around>audit Logging.before:audit body:audit@target Logging.afterReturning:audit Logging.after:audit Logging.around<audit Metrics.afterReturning:audit Metrics.after:audit Metrics.around<audit inventory.reserve Logging.afterThrowing:place Logging.after:place Logging.around!place Metrics.afterThrowing:place Metrics.after:place Metrics.around!place",
    "jdk|class|loggingFirst|plain|none|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|plain|none|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|plain|this|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|plain|this|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|plain|self|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|plain|self|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|final|none|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|final|none|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|final|this|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|final|this|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|final|self|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|loggingFirst|final|self|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|plain|none|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|plain|none|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|plain|this|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|plain|this|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|plain|self|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|plain|self|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|final|none|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|final|none|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|final|this|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|final|this|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|final|self|returns": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | ",
    "jdk|class|metricsFirst|final|self|throws": "startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named 'orderService' is expected to be of type 'g13.aop.OrderService' but was actually of type 'jdk.proxy2.$Proxy51' | "
  };

  var DEFAULT = { proxy: 'cglib', inject: 'interface', order: 'loggingFirst', method: 'plain', call: 'none', fail: false };
  function norm(cfg) {
    var c = {}; cfg = cfg || {};
    Object.keys(DEFAULT).forEach(function (k) { c[k] = cfg[k] === undefined ? DEFAULT[k] : cfg[k]; });
    c.fail = !!c.fail;
    return c;
  }
  function keyOf(c) { return [c.proxy, c.inject, c.order, c.method, c.call, c.fail ? 'throws' : 'returns'].join('|'); }

  /* ---------------- model ---------------- */
  function Thrown(java, msg) { this.java = java; this.msg = msg; }

  function simulate(cfg) {
    var c = norm(cfg);
    var steps = [], events = [];
    var aspects = c.order === 'loggingFirst' ? ['Logging', 'Metrics'] : ['Metrics', 'Logging'];
    var proxyClass = c.proxy === 'cglib' ? CGLIB_CLASS : JDK_CLASS;
    function step(at, text, o) {
      o = o || {};
      steps.push({ at: at, aspect: o.aspect || null, text: text, ev: o.ev || null, kind: o.kind || 'info' });
      if (o.ev) events.push(o.ev);
    }
    function result(outcome, startup) { return { cfg: c, key: keyOf(c), outcome: outcome, events: events, steps: steps, proxyClass: proxyClass, aspects: aspects, startup: !!startup }; }

    if (c.proxy === 'jdk' && c.inject === 'class') {
      step('proxy', 'At startup Spring wraps orderService in a JDK dynamic proxy (' + JDK_CLASS + '). That class implements OrderOps but does not extend OrderService.', { kind: 'start' });
      step('caller', 'The caller\'s constructor asks for an OrderService. The proxy is not an OrderService, so Spring cannot inject it: the application fails to start and no call ever happens.', { kind: 'exception' });
      return result('startup-failure UnsatisfiedDependencyException / BeanNotOfRequiredTypeException: Bean named \'orderService\' is expected to be of type \'g13.aop.OrderService\' but was actually of type \'' + JDK_CLASS + '\'', true);
    }

    function advised(m, body) {
      aspects.forEach(function (a, i) {
        step('proxy', a + ' (@Order(' + (i + 1) + ')) @Around starts for ' + m + '()' + (i === 0 ? ': the lowest order is the outermost layer, so it runs first on the way in.' : ' and calls proceed().'), { aspect: a, ev: a + '.around>' + m });
        step('proxy', a + ' @Before ' + m + '()', { aspect: a, ev: a + '.before:' + m });
      });
      try { body(); }
      catch (e) {
        if (!(e instanceof Thrown)) throw e;
        aspects.slice().reverse().forEach(function (a) {
          step('proxy', a + ' @AfterThrowing ' + m + '(): the exception passes back out through this aspect.', { aspect: a, ev: a + '.afterThrowing:' + m });
          step('proxy', a + ' @After ' + m + '() (runs like a finally block).', { aspect: a, ev: a + '.after:' + m });
          step('proxy', a + ' @Around: proceed() threw ' + e.java + '; the advice rethrows it.', { aspect: a, ev: a + '.around!' + m });
        });
        throw e;
      }
      aspects.slice().reverse().forEach(function (a, i) {
        step('proxy', a + ' @AfterReturning ' + m + '()' + (i === 0 ? ': the innermost aspect finishes first on the way out.' : ''), { aspect: a, ev: a + '.afterReturning:' + m });
        step('proxy', a + ' @After ' + m + '()', { aspect: a, ev: a + '.after:' + m });
        step('proxy', a + ' @Around: proceed() returned; the advice returns the result.', { aspect: a, ev: a + '.around<' + m });
      });
    }

    step('caller', 'The caller holds a field typed ' + (c.inject === 'class' ? 'OrderService' : 'OrderOps') + '. Spring injected the proxy (' + proxyClass + '), not the OrderService object itself.', { kind: 'start' });

    if (c.method === 'final' && c.proxy === 'cglib') {
      step('proxy', 'The caller calls place(). place() is final, so the CGLIB subclass could not override it: the original code runs directly on the proxy object, and no advice runs.', { ev: 'body:place@proxy' });
      try {
        if (c.call === 'this') {
          step('proxy', 'place() calls this.audit(). Here this is the proxy object itself, so audit() goes through the proxy\'s interceptor and IS advised.');
          advised('audit', function () { step('target', 'audit() runs on the real target.', { ev: 'body:audit@target' }); });
        }
        if (c.call === 'self') {
          step('proxy', 'place() calls self.audit(), but the proxy object was created without running the constructor or injection: its self field is null.');
          throw new Thrown('NullPointerException');
        }
        step('proxy', 'place() calls inventory.reserve(), but the proxy object\'s inventory field is null (Spring creates the proxy instance without running the constructor).');
        throw new Thrown('NullPointerException');
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        step('caller', 'The caller receives a NullPointerException. ' + (c.fail ? 'The planned IllegalStateException is never reached.' : ''), { kind: 'exception' });
        return result('threw NullPointerException');
      }
    }

    step('proxy', 'The caller calls place() on the proxy. The pointcut matches, so the proxy runs the advice chain before the real method.' +
      (c.method === 'final' ? ' place() is final, but a JDK proxy implements the OrderOps interface instead of subclassing OrderService, so final makes no difference.' : ''));
    var outcome;
    try {
      advised('place', function () {
        step('target', 'The proxy calls place() on the target: a separate OrderService instance (not super.place()).', { ev: 'body:place@target' });
        if (c.call === 'this') step('target', 'place() calls this.audit(). Inside the target, this is the target, not the proxy, so audit() runs with no advice at all: self-invocation.', { ev: 'body:audit@target' });
        if (c.call === 'self') {
          step('target', 'place() calls self.audit() through the injected proxy reference, so the call goes back out through the proxy.');
          advised('audit', function () { step('target', 'audit() runs on the target.', { ev: 'body:audit@target' }); });
        }
        step('inventory', 'place() calls inventory.reserve(). Inventory is not matched by the pointcut, so it is called directly.', { ev: 'inventory.reserve' });
        if (c.fail) { step('target', 'place() throws IllegalStateException("out of stock").'); throw new Thrown('IllegalStateException', 'out of stock'); }
        step('target', 'place() returns "ok".');
      });
      outcome = 'returned ok';
      step('caller', 'The caller receives "ok".', { kind: 'done' });
    } catch (e) {
      if (!(e instanceof Thrown)) throw e;
      outcome = 'threw ' + e.java + (e.msg ? ': ' + e.msg : '');
      step('caller', 'The caller receives ' + e.java + (e.msg ? ' ("' + e.msg + '")' : '') + '. The advice saw it but did not swallow it.', { kind: 'exception' });
    }
    return result(outcome);
  }

  function recorded(c) {
    var r = RUNS[keyOf(norm(c))];
    if (!r) return null;
    var i = r.indexOf(' | ');
    var ev = r.slice(i + 3).trim();
    return { outcome: r.slice(0, i), events: ev ? ev.split(' ') : [] };
  }

  /* ---------------- presets (outcomes come from RUNS) ---------------- */
  function P(label, cfg) { return { label: label, cfg: cfg }; }
  var PRESETS = {
    basic: P('Basic call: two aspects wrap place() (CGLIB, Boot default)', {}),
    throws: P('The target throws: @AfterThrowing and @After run, the caller still gets the exception', { fail: true }),
    order: P('Swap @Order: Metrics becomes the outer aspect', { order: 'metricsFirst' }),
    self: P('Self-invocation: place() calls this.audit(), so audit() gets no advice', { call: 'this' }),
    selfFix: P('Fix: place() calls audit() through an injected proxy (self.audit())', { call: 'self' }),
    final: P('final place() with a CGLIB proxy: no advice, then NullPointerException', { method: 'final' }),
    finalThis: P('final place() calls this.audit(): now this IS the proxy', { method: 'final', call: 'this' }),
    finalJdk: P('final place() with a JDK proxy: advised as normal', { proxy: 'jdk', method: 'final' }),
    jdkClass: P('JDK proxy, caller injects OrderService by class: startup fails', { proxy: 'jdk', inject: 'class' })
  };

  var CONTROLS = {
    proxy: { label: 'Proxy type', opts: [['cglib', 'CGLIB subclass (Spring Boot default)'], ['jdk', 'JDK dynamic proxy (proxy-target-class=false)']] },
    inject: { label: 'Caller injects', opts: [['interface', 'by interface: OrderOps'], ['class', 'by class: OrderService']] },
    method: { label: 'place() is', opts: [['plain', 'a normal public method'], ['final', 'a public final method']] },
    call: { label: 'Inside place()', opts: [['none', 'no internal call'], ['this', 'this.audit() (self-invocation)'], ['self', 'self.audit() via an injected proxy']] },
    order: { label: 'Aspect order', opts: [['loggingFirst', 'Logging @Order(1), Metrics @Order(2)'], ['metricsFirst', 'Metrics @Order(1), Logging @Order(2)']] },
    fail: { label: 'The target throws IllegalStateException', check: true }
  };

  function javaFor(c) {
    if (c.proxy === 'jdk' && c.inject === 'class') {
      return '# application.properties\nspring.aop.proxy-target-class=false\n\n@Component\nclass Caller {\n    Caller(OrderService service) { … }   // concrete class, not OrderOps\n}';
    }
    var fin = c.method === 'final' ? 'final ' : '';
    var inner = c.call === 'this' ? '        this.audit();            // self-invocation\n' : c.call === 'self' ? '        self.audit();            // through the proxy\n' : '';
    return (c.proxy === 'jdk' ? '# application.properties\nspring.aop.proxy-target-class=false\n\n' : '') +
      '@Service\nclass OrderService implements OrderOps {\n    private final Inventory inventory;\n' + (c.call === 'self' ? '    @Autowired @Lazy private OrderOps self;\n' : '') +
      '\n    public ' + fin + 'String place() {\n' + inner + '        inventory.reserve();\n' + (c.fail ? '        throw new IllegalStateException("out of stock");\n' : '        return "ok";\n') + '    }\n    public void audit() { … }\n}\n\n' +
      '@Aspect @Component @Order(1) class ' + (c.order === 'loggingFirst' ? 'Logging' : 'Metrics') + 'Aspect { … }\n' +
      '@Aspect @Component @Order(2) class ' + (c.order === 'loggingFirst' ? 'Metrics' : 'Logging') + 'Aspect { … }';
  }

  var styled = false;
  function addStyle() {
    if (styled) return; styled = true;
    var s = document.createElement('style');
    s.textContent =
      '.sp-lane{display:flex;flex-direction:column;align-items:stretch;gap:4px;margin:8px 0}' +
      '@media (min-width:700px){.sp-lane{flex-direction:row;align-items:center}}' +
      '.sp-box{flex:1 1 0;min-width:0;border:2px solid var(--border);border-radius:10px;padding:8px;background:var(--bg);transition:box-shadow .25s,border-color .25s}' +
      '.sp-box h5{margin:0 0 2px;font-size:.95em}.sp-box small{display:block;color:var(--muted);font-family:var(--font-mono);font-size:.78em;overflow-wrap:anywhere}' +
      '.sp-box.sp-hot{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}' +
      '.sp-box.sp-bad{border-color:var(--danger)}' +
      '.sp-arrow{text-align:center;color:var(--muted);font-size:1.2em;line-height:1}' +
      '.sp-arrow::before{content:"\\2193"}@media (min-width:700px){.sp-arrow::before{content:"\\2192"}}' +
      '.sp-arrow.sp-flow{color:var(--accent);font-weight:700}' +
      '.sp-asps{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}' +
      '.sp-asp{border:1px solid var(--border);border-radius:6px;padding:1px 6px;font-size:.8em}' +
      '.sp-asp.sp-hot{background:var(--accent-soft);border-color:var(--accent);font-weight:700}' +
      '.sp-rec{margin:0;padding-left:1.3em;font-size:.82em;font-family:var(--font-mono);max-height:220px;overflow:auto}' +
      '.sp-rec li.sp-done{color:var(--text)}.sp-rec li{color:var(--muted)}' +
      '.sp [hidden]{display:none !important}' +
      '@media (prefers-reduced-motion:reduce){.sp-box{transition:none}}';
    document.head.appendChild(s);
  }

  function mount(slot, spec) {
    spec = spec || {};
    addStyle();
    var uid = 'sp' + Math.floor(Math.random() * 1e6);
    var controls = spec.controls || Object.keys(CONTROLS);
    var presetList = (spec.presets || Object.keys(PRESETS)).map(function (p, i) {
      return typeof p === 'string' ? { key: p, label: PRESETS[p].label, cfg: PRESETS[p].cfg } : { key: 'custom' + i, label: p.label, cfg: p.cfg };
    });
    var R = null, shown = 0, presetKey = null, timer = null;

    function opts(list, sel) { return list.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === sel ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join(''); }
    var lbl44 = 'min-height:44px;display:flex;align-items:center;gap:6px';

    slot.innerHTML =
      '<figure class="widget hm sp" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">' + esc(spec.title || 'Proxy call path') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      '<div class="widget-controls">' +
      '<div class="hm-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      presetList.map(function (p) { return '<option value="' + p.key + '">' + esc(p.label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-sp="load">Load</button></div>' +
      '<details class="sp-config"><summary style="' + lbl44 + ';cursor:pointer">⚙ Set the switches yourself ▾</summary>' +
      '<form class="sp-form" style="display:grid;gap:8px;margin-top:8px">' +
      controls.map(function (k) {
        var d = CONTROLS[k];
        if (d.check) return '<label class="hm-check" style="' + lbl44 + '"><input type="checkbox" name="' + k + '"> ' + esc(d.label) + '</label>';
        return '<div class="hm-row"><label>' + esc(d.label) + ' <select name="' + k + '">' + opts(d.opts, DEFAULT[k]) + '</select></label></div>';
      }).join('') +
      '<div class="hm-row"><button type="submit" class="btn primary">Run this combination</button></div></form></details>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<div class="sp-lane" aria-hidden="true">' +
      '<div class="sp-box" data-at="caller"><h5>Caller</h5><small class="sp-ctype"></small></div><div class="sp-arrow" data-arrow="1"></div>' +
      '<div class="sp-box" data-at="proxy"><h5>Proxy</h5><small class="sp-pclass"></small><div class="sp-asps"></div></div><div class="sp-arrow" data-arrow="2"></div>' +
      '<div class="sp-box" data-at="target"><h5>Target</h5><small>OrderService</small></div><div class="sp-arrow" data-arrow="3"></div>' +
      '<div class="sp-box" data-at="inventory"><h5>Inventory</h5><small>not advised</small></div></div>' +
      '<div class="hm-queue-host"><div class="hm-queue"><span class="sp-qtext"></span>' +
      '<button type="button" class="btn" data-sp="step">Step ▸</button><button type="button" class="btn" data-sp="play">Play ▶</button>' +
      '<button type="button" class="btn" data-sp="runall">Run all ▸▸</button><button type="button" class="btn" data-sp="replay">Replay ↺</button></div></div>' +
      '<p class="sp-now" aria-live="polite" style="margin:4px 0 8px;font-weight:600"></p>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Code for this combination</h4><pre class="sp-code" style="font-size:.8em;max-height:260px;overflow:auto;margin:0"><code class="language-java"></code></pre>' +
      '<h4 style="margin-top:10px">Caller sees</h4><div class="sp-out"></div></section>' +
      '<section class="hm-panel"><h4>Recorded run</h4><p class="sp-ver" style="font-size:.8em;margin:0 0 6px;color:var(--muted)"></p><ol class="sp-rec"></ol></section></div>' +
      '<section class="hm-panel"><h4>What just happened (newest first)</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '</figure>';

    var fig = slot.querySelector('.sp');
    function f(name) { return slot.querySelector('.sp-form [name="' + name + '"]'); }
    function writeForm(c) { controls.forEach(function (k) { var el = f(k); if (!el) return; if (CONTROLS[k].check) el.checked = !!c[k]; else el.value = c[k]; }); }
    function readForm() { var c = {}; controls.forEach(function (k) { var el = f(k); c[k] = CONTROLS[k].check ? el.checked : el.value; }); return Object.assign({}, R ? R.cfg : DEFAULT, c); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    function render() {
      if (!R) return;
      var done = shown >= R.steps.length, cur = shown > 0 ? R.steps[shown - 1] : null, prev = shown > 1 ? R.steps[shown - 2] : null;
      slot.querySelector('.sp-ctype').textContent = 'field type ' + (R.cfg.inject === 'class' ? 'OrderService' : 'OrderOps');
      slot.querySelector('.sp-pclass').textContent = R.proxyClass;
      slot.querySelector('.sp-asps').innerHTML = R.aspects.map(function (a, i) { return '<span class="sp-asp" data-aspect="' + a + '">' + (i + 1) + ' · ' + a + '</span>'; }).join('');
      var order = ['caller', 'proxy', 'target', 'inventory'];
      fig.querySelectorAll('.sp-box').forEach(function (b) {
        var at = b.getAttribute('data-at');
        b.classList.toggle('sp-hot', !!cur && cur.at === at);
        b.classList.toggle('sp-bad', done && R.outcome.indexOf('returned') !== 0 && at === 'caller');
      });
      fig.querySelectorAll('.sp-asp').forEach(function (s) { s.classList.toggle('sp-hot', !!cur && cur.aspect === s.getAttribute('data-aspect')); });
      fig.querySelectorAll('.sp-arrow').forEach(function (ar) {
        var n = +ar.getAttribute('data-arrow');
        var lit = cur && prev && cur.at !== prev.at && Math.min(order.indexOf(cur.at), order.indexOf(prev.at)) === n - 1 && Math.abs(order.indexOf(cur.at) - order.indexOf(prev.at)) === 1;
        ar.classList.toggle('sp-flow', !!lit);
      });
      slot.querySelector('.sp-now').textContent = cur ? cur.text : 'Press Step or Play to follow the call.';
      slot.querySelector('.sp-qtext').textContent = (presetKey ? labelOf(presetKey) + ': ' : '') + (done ? 'finished.' : 'step ' + (shown + 1) + ' of ' + R.steps.length + '.');
      ['step', 'play', 'runall'].forEach(function (k) { slot.querySelector('[data-sp="' + k + '"]').hidden = done; });
      slot.querySelector('[data-sp="replay"]').hidden = !done;
      slot.querySelector('[data-sp="play"]').textContent = timer ? 'Pause ❚❚' : 'Play ▶';
      var code = slot.querySelector('.sp-code code'); code.textContent = javaFor(R.cfg);
      var bad = R.outcome.indexOf('returned') !== 0;
      slot.querySelector('.sp-out').innerHTML = done ? '<p' + (bad ? ' class="hm-crash"' : '') + '>' + esc(R.startup ? 'Application failed to start: ' + R.outcome.replace('startup-failure ', '') : R.outcome) + '</p>' : '<p class="hm-more">…still running</p>';
      var rec = recorded(R.cfg), firedEv = R.steps.slice(0, shown).filter(function (s) { return s.ev; }).length;
      var match = rec && rec.outcome === R.outcome && rec.events.join(' ') === R.events.join(' ');
      slot.querySelector('.sp-ver').textContent = (match ? '✓ The simulation matches this real run. ' : '✗ No matching recording. ') + VERSION + '.';
      slot.querySelector('.sp-rec').innerHTML = rec ? (rec.events.length ? rec.events.map(function (e, i) { return '<li' + (i < firedEv ? ' class="sp-done"' : '') + '>' + esc(e) + '</li>'; }).join('') : '<li class="sp-done">(no method ran)</li>') +
        '<li class="sp-done">→ ' + esc(rec.outcome) + '</li>' : '';
      slot.querySelector('.hm-log').innerHTML = R.steps.slice(0, shown).reverse().map(function (s, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(s.text) + '</li>'; }).join('');
    }
    function labelOf(k) { var p = presetList.filter(function (x) { return x.key === k; })[0]; return p ? p.label : ''; }
    function focusLog() { var lg = slot.querySelector('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }
    function focusStep() { var b = slot.querySelector('[data-sp="step"]'); if (b && !b.hidden) b.focus(); else focusLog(); }
    function run(cfg, key) { stop(); presetKey = key || null; R = simulate(cfg); shown = 0; writeForm(R.cfg); render(); }
    function err(m) { slot.querySelector('.hm-error').textContent = m || ''; }
    function advance() {
      if (!document.body.contains(slot)) { stop(); return; }
      if (shown < R.steps.length) shown++;
      if (shown >= R.steps.length) stop();
      render();
    }

    slot.querySelector('.sp-form').addEventListener('submit', function (e) { e.preventDefault(); err(''); run(readForm(), null); focusStep(); });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sp]');
      if (!b) return;
      var a = b.getAttribute('data-sp');
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        var p = presetList.filter(function (x) { return x.key === key; })[0];
        err(''); run(Object.assign({}, DEFAULT, spec.initial || {}, p.cfg), key); focusStep();
      }
      if (a === 'step' && R && shown < R.steps.length) { stop(); shown++; render(); focusStep(); }
      if (a === 'play' && R) {
        if (timer) { stop(); render(); focusStep(); return; }
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce) { shown = R.steps.length; render(); focusLog(); return; }
        timer = setInterval(advance, 700); advance();
        var pb = slot.querySelector('[data-sp="play"]'); if (pb && !pb.hidden) pb.focus(); else focusLog();
      }
      if (a === 'runall' && R) { stop(); shown = R.steps.length; render(); focusLog(); }
      if (a === 'replay' && R) { stop(); shown = 0; render(); focusStep(); }
    });

    var first = presetList[0];
    run(Object.assign({}, DEFAULT, spec.initial || {}, first ? first.cfg : {}), first ? first.key : null);
    if (first) slot.querySelector('#' + uid + '-preset').value = first.key;

    /* test hook (used by the automated browser checks only) */
    slot.proxyState = function () { return { R: R, shown: shown, playing: !!timer }; };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-proxy'] = { mount: mount, model: simulate, runs: RUNS, recorded: recorded, presets: PRESETS };
})();
