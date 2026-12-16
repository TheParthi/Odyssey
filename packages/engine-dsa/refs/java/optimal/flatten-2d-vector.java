import java.util.*;

class Solution {
    private final int[][] vec;
    private int row = 0, col = 0;

    public Solution(int[][] vec) {
        this.vec = vec;
    }

    private void skipEmpty() {
        while (row < vec.length && col == vec[row].length) {
            row++;
            col = 0;
        }
    }

    public int next() {
        skipEmpty();
        return vec[row][col++];
    }

    public boolean hasNext() {
        skipEmpty();
        return row < vec.length;
    }
}
