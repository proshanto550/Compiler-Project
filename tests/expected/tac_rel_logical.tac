x = 4
y = 9
t1 = x < y
t2 = y >= 9
t3 = t1 && t2
r1 = t3
t4 = x == y
t5 = !t4
t6 = x != 0
t7 = y > x
t8 = t6 && t7
t9 = x <= 4
t10 = t8 && t9
t11 = t5 || t10
r2 = t11
print r1
print r2
