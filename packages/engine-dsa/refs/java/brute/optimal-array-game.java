import java.util.*;

class Solution {
    int[] arr;
    long diff(int i, int j) {
        if (i == j) return arr[i];
        long left = arr[i] - diff(i + 1, j);
        long right = arr[j] - diff(i, j - 1);
        return Math.max(left, right);
    }
    public int solve(int[] arr) {
        this.arr = arr;
        return (int) diff(0, arr.length - 1);
    }
}
