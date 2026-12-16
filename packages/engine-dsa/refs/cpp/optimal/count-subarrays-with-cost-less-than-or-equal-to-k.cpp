int solve(vector<int>& nums, long long k) {
    int n = nums.size();
    deque<int> maxQ, minQ;
    int left = 0;
    long long count = 0;
    for (int right = 0; right < n; right++) {
        while (!maxQ.empty() && nums[maxQ.back()] <= nums[right]) maxQ.pop_back();
        maxQ.push_back(right);
        while (!minQ.empty() && nums[minQ.back()] >= nums[right]) minQ.pop_back();
        minQ.push_back(right);
        while (((long long)nums[maxQ.front()] - nums[minQ.front()]) * (right - left + 1) > k) {
            left++;
            if (maxQ.front() < left) maxQ.pop_front();
            if (minQ.front() < left) minQ.pop_front();
        }
        count += right - left + 1;
    }
    return (int)count;
}
