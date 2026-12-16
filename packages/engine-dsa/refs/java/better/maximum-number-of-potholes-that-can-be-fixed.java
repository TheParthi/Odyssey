import java.util.*;

class Solution {
    public int solve(String road, int budget) {
        List<Integer> runs = new ArrayList<>();
        int len = 0, left = budget, fixed = 0;
        for (int i = 0; i < road.length(); i++) {
            if (road.charAt(i) == 'x') len++;
            else if (len > 0) { runs.add(len); len = 0; }
        }
        if (len > 0) runs.add(len);
        runs.sort(Collections.reverseOrder());
        for (int i = 0; i < runs.size() && left > 1; i++) {
            if (left >= runs.get(i) + 1) { fixed += runs.get(i); left -= runs.get(i) + 1; }
            else { fixed += left - 1; left = 0; }
        }
        return fixed;
    }
}
