a = 10
b = 20
t1 = a < b
ifFalse t1 goto L1
print a
L1:
t2 = a == b
ifFalse t2 goto L2
print a
goto L3
L2:
print b
L3:
