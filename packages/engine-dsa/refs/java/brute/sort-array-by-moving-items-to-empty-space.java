import java.util.*;

class Solution {
    public int solve(int[] nums) {
        return Math.min(countMoves(nums, 0), countMoves(nums, 1));
    }

    private int countMoves(int[] nums, int s) {
        int n = nums.length;
        int[] arr = nums.clone();
        int home = (n - s) % n;
        int moves = 0;
        int hole = indexOf(arr, 0);
        int j = 0;
        while (j < n) {
            if (hole != home) {
                int want = (hole + s) % n;
                int from = indexOf(arr, want);
                arr[hole] = want;
                arr[from] = 0;
                hole = from;
                moves++;
            } else if (arr[j] != (j + s) % n) {
                arr[hole] = arr[j];
                arr[j] = 0;
                hole = j;
                moves++;
            } else {
                j++;
            }
        }
        return moves;
    }

    private int indexOf(int[] a, int v) {
        for (int i = 0; i < a.length; i++) if (a[i] == v) return i;
        return -1;
    }
}
