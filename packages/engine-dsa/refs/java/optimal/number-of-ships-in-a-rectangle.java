import java.util.*;

class Solution {
    private int[][] ships;

    private boolean hasShips(int[] tr, int[] bl) {
        for (int[] s : ships) if (s[0] >= bl[0] && s[0] <= tr[0] && s[1] >= bl[1] && s[1] <= tr[1]) return true;
        return false;
    }

    private int count(int[] tr, int[] bl) {
        if (bl[0] > tr[0] || bl[1] > tr[1]) return 0;
        if (!hasShips(tr, bl)) return 0;
        if (tr[0] == bl[0] && tr[1] == bl[1]) return 1;
        int mx = Math.floorDiv(tr[0] + bl[0], 2), my = Math.floorDiv(tr[1] + bl[1], 2);
        return count(new int[] { mx, my }, bl)
            + count(new int[] { tr[0], my }, new int[] { mx + 1, bl[1] })
            + count(new int[] { mx, tr[1] }, new int[] { bl[0], my + 1 })
            + count(tr, new int[] { mx + 1, my + 1 });
    }

    public int solve(int[][] ships, int[] topRight, int[] bottomLeft) {
        this.ships = ships;
        return count(topRight, bottomLeft);
    }
}
