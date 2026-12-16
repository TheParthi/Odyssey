import java.util.*;

class Solution {
    public int[][] solve(int[] roll, int[] marks) {
        TreeMap<Integer, Integer> store = new TreeMap<>();
        for (int i = 0; i < roll.length; i++) store.put(roll[i], marks[i]);
        int[][] out = new int[store.size()][];
        int k = 0;
        for (Map.Entry<Integer, Integer> e : store.entrySet()) out[k++] = new int[] { e.getKey(), e.getValue() };
        return out;
    }
}
