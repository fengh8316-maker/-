"""
第 2 课：字符串操作 + 输入
"""
# 1. 字符串拼接
first = "Python"
last = "很好学"
full = first + " " + last
print(full)

# 2. f-string（格式化字符串，最常用）
name = "小明"
age = 25
print(f"我叫{name}，今年{age}岁")

# 3. 字符串方法
text = "  Hello, Python!  "
print(text.lower())       # 转小写
print(text.upper())       # 转大写
print(text.strip())       # 去掉首尾空格
print(text.replace("Python", "世界"))  # 替换
print(len(text))          # 长度

# 4. input() 获取用户输入（在终端中会等待你打字）
# 下面这行取消注释后运行，会等待你输入
# user_name = input("请输入你的名字：")
# print(f"你好，{user_name}！欢迎学习Python。")
print("input() 可以获取用户输入，但需要你在终端中打字")
