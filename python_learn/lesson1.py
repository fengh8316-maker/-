"""
第 1 课：第一个程序 + 变量
"""
# 1. 打印输出
print("Hello World!")
print("你好，Python！")

# 2. 变量和类型
name = "小明"        # 字符串
age = 25             # 整数
height = 1.75        # 浮点数（小数）
is_student = True    # 布尔值（True/False）

print(name, age, height, is_student)

# 3. 变量可以随时改变
name = "小红"
age = 30
print(name, age)

# 4. type() 查看数据类型
print(type(name))       # <class 'str'>
print(type(age))        # <class 'int'>
print(type(height))     # <class 'float'>
print(type(is_student)) # <class 'bool'>
