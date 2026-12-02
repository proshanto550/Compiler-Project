i = 0
total = 0
L1:
t1 = i < 3
ifFalse t1 goto L2
j_s1 = 0
L3:
t2 = j_s1 < 2
ifFalse t2 goto L4
t3 = j_s1 == 1
ifFalse t3 goto L5
t4 = total + i
t5 = t4 + j_s1
total = t5
L5:
t6 = j_s1 + 1
j_s1 = t6
goto L3
L4:
t7 = i + 1
i = t7
goto L1
L2:
print total
