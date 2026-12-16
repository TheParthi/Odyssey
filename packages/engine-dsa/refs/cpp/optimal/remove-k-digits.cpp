string solve(string& num, int k) {
    string stack;
    for (char d : num) {
        while (k > 0 && !stack.empty() && stack.back() > d) {
            stack.pop_back();
            k--;
        }
        stack.push_back(d);
    }
    while (k > 0 && !stack.empty()) {
        stack.pop_back();
        k--;
    }
    size_t i = stack.find_first_not_of('0');
    string trimmed = i == string::npos ? "" : stack.substr(i);
    return trimmed.empty() ? "0" : trimmed;
}
