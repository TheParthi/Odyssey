string solve(string num) {
    size_t dot = num.find('.');
    size_t end = dot == string::npos ? num.size() : dot;
    char last = num[end - 1];
    return string("02468").find(last) != string::npos ? "even" : "odd";
}
