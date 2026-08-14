"""Landing Page Builder Advanced - landing-page-builder-advanced

Generate content programmatically.
"""
import random
import string

def generate(length=12):
    chars = string.ascii_letters + string.digits
    return "".join(random.choice(chars) for _ in range(length))

def generate_batch(count, length=12):
    return [generate(length) for _ in range(count)]

def main():
    print("Landing Page Builder Advanced")
    print(f"Generated: {generate(16)}")
    for item in generate_batch(3):
        print(item)

if __name__ == "__main__":
    main()
