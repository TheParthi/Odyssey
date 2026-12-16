string solve(int num) {
    static const char* small[] = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"};
    static const char* tens[] = {"", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"};
    if (num == 0) return "zero";
    vector<string> words;
    int thousands = num / 1000, hundreds = (num / 100) % 10, lastTwo = num % 100;
    if (thousands > 0) { words.push_back(small[thousands]); words.push_back("thousand"); }
    if (hundreds > 0) { words.push_back(small[hundreds]); words.push_back("hundred"); }
    if (lastTwo >= 20) {
        words.push_back(tens[lastTwo / 10]);
        if (lastTwo % 10 > 0) words.push_back(small[lastTwo % 10]);
    } else if (lastTwo > 0) words.push_back(small[lastTwo]);
    string out;
    for (size_t i = 0; i < words.size(); i++) { if (i) out += ' '; out += words[i]; }
    return out;
}
