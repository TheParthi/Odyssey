class Solution {
    public int[] solve(int[] numbers, int target) {
        int lo = 0, hi = numbers.length - 1;
        long s = (long) numbers[lo] + numbers[hi];
        while (s != target) {
            if (s < target) lo++;
            else hi--;
            s = (long) numbers[lo] + numbers[hi];
        }
        return new int[] { lo + 1, hi + 1 };
    }
}
