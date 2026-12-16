import java.util.*;

class Solution {
    private final List<Integer> items = new ArrayList<>();
    private int pos = 0;

    public Solution(int[][] vec) {
        for (int[] row : vec) for (int x : row) items.add(x);
    }

    public int next() {
        return items.get(pos++);
    }

    public boolean hasNext() {
        return pos < items.size();
    }
}
