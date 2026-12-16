int bestJoin(const vector<int>& list, int splitTime) {
    if (list.size() == 1) return list[0];
    int answer = INT_MAX;
    for (size_t i = 0; i < list.size(); i++) {
        for (size_t j = i + 1; j < list.size(); j++) {
            vector<int> rest;
            for (size_t k = 0; k < list.size(); k++) if (k != i && k != j) rest.push_back(list[k]);
            rest.push_back(max(list[i], list[j]) + splitTime);
            answer = min(answer, bestJoin(rest, splitTime));
        }
    }
    return answer;
}

int solve(vector<int>& timeReq, int splitTime) {
    return bestJoin(timeReq, splitTime);
}
