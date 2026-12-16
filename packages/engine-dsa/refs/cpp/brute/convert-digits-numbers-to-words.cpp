string solve(int num) {
    const vector<string> ones = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
        "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"};
    const vector<string> tens = {"", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"};
    if (num == 0) return "zero";
    int rest = num, thousands = 0;
    while (rest >= 1000) { rest -= 1000; thousands++; }
    int hundreds = 0;
    while (rest >= 100) { rest -= 100; hundreds++; }
    int tensDigit = 0;
    while (rest >= 10) { rest -= 10; tensDigit++; }
    vector<string> words;
    if (thousands > 0) { words.push_back(ones[thousands]); words.push_back("thousand"); }
    if (hundreds > 0) { words.push_back(ones[hundreds]); words.push_back("hundred"); }
    if (tensDigit == 1) words.push_back(ones[10 + rest]);
    else if (tensDigit > 1) words.push_back(tens[tensDigit]);
    if (tensDigit != 1 && rest > 0) words.push_back(ones[rest]);
    string out;
    for (size_t i = 0; i < words.size(); i++) {
        if (i > 0) out += ' ';
        out += words[i];
    }
    return out;
}
