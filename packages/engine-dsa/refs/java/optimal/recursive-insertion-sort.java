import java.util.*;

class Solution {
    private int[] a;

    public int[] solve(int[] nums) {
        a = nums.clone();
        insert(1);
        return a;
    }

    private void insert(int i) {
        if (i >= a.length) return;
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
        insert(i + 1);
    }
}
