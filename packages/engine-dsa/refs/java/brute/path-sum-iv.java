class Solution {
    public int solve(int[] nums) {
        int total = 0;
        for (int code : nums) {
            int depth = code / 100;
            int pos = code / 10 % 10;
            boolean hasChild = false;
            for (int c : nums) {
                if (c / 100 == depth + 1 && (c / 10 % 10 + 1) / 2 == pos) {
                    hasChild = true;
                    break;
                }
            }
            if (hasChild) continue;
            int d = depth, p = pos, sum = 0;
            while (d >= 1) {
                for (int c : nums) {
                    if (c / 100 == d && c / 10 % 10 == p) {
                        sum += c % 10;
                        break;
                    }
                }
                d--;
                p = (p + 1) / 2;
            }
            total += sum;
        }
        return total;
    }
}
