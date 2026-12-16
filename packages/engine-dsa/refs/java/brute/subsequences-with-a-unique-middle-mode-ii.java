import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long count = 0;
        for (int a = 0; a < n; a++) {
            for (int b = a + 1; b < n; b++) {
                for (int c = b + 1; c < n; c++) {
                    for (int d = c + 1; d < n; d++) {
                        for (int e = d + 1; e < n; e++) {
                            int[] pick = {nums[a], nums[b], nums[c], nums[d], nums[e]};
                            int mid = pick[2];
                            int midCount = occurrences(pick, mid);
                            boolean rival = false;
                            for (int y : pick) {
                                if (y != mid && occurrences(pick, y) >= midCount) {
                                    rival = true;
                                    break;
                                }
                            }
                            if (!rival) {
                                count++;
                            }
                        }
                    }
                }
            }
        }
        return (int) (count % 1000000007L);
    }

    private int occurrences(int[] pick, int value) {
        int k = 0;
        for (int z : pick) {
            if (z == value) {
                k++;
            }
        }
        return k;
    }
}
