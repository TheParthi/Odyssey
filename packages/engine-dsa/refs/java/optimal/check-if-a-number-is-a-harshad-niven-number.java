class Solution {
    public boolean solve(int n) {
        int sum = 0;
        for (int rest = n; rest > 0; rest /= 10) sum += rest % 10;
        return n % sum == 0;
    }
}
