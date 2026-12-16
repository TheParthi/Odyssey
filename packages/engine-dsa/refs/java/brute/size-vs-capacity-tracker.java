import java.util.*;

class Solution {
    public String[] solve(int[] nums) {
        Integer[] store = new Integer[0];
        int cap = 0, size = 0;
        String[] lines = new String[nums.length];
        for (int t = 0; t < nums.length; t++) {
            if (size == cap) {
                Integer[] bigger = new Integer[cap == 0 ? 1 : cap * 2];
                for (int i = 0; i < size; i++) bigger[i] = store[i];
                store = bigger;
                cap = bigger.length;
            }
            store[size] = nums[t];
            size++;
            lines[t] = size + " " + cap;
        }
        return lines;
    }
}
