import java.util.*;

class Solution {
    public int solve(int[][] lights) {
        TreeMap<Integer, Integer> diff = new TreeMap<>();
        for (int[] l : lights) {
            diff.merge(l[0] - l[1], 1, Integer::sum);
            diff.merge(l[0] + l[1] + 1, -1, Integer::sum);
        }
        int bright = 0, best = -1, answer = 0;
        for (Map.Entry<Integer, Integer> e : diff.entrySet()) {
            bright += e.getValue();
            if (bright > best) {
                best = bright;
                answer = e.getKey();
            }
        }
        return answer;
    }
}
