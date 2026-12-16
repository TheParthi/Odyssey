bool solve(vector<string>& numbers) {
    for (size_t i = 0; i < numbers.size(); i++)
        for (size_t j = 0; j < numbers.size(); j++)
            if (i != j && numbers[j].size() >= numbers[i].size() && numbers[j].compare(0, numbers[i].size(), numbers[i]) == 0) return false;
    return true;
}
