import java.util.*;

class Solution {
    public int[] solve(int width, int height, int[][] food, String[] moves) {
        List<int[]> body = new ArrayList<>();
        body.add(new int[] { 0, 0 });
        int eaten = 0;
        boolean over = false;
        int[] out = new int[moves.length];
        for (int k = 0; k < moves.length; k++) {
            String dir = moves[k];
            if (over) {
                out[k] = -1;
                continue;
            }
            int[] head = body.get(body.size() - 1);
            int r = head[0] + (dir.equals("D") ? 1 : 0) - (dir.equals("U") ? 1 : 0);
            int c = head[1] + (dir.equals("R") ? 1 : 0) - (dir.equals("L") ? 1 : 0);
            if (r < 0 || r >= height || c < 0 || c >= width) {
                over = true;
                out[k] = -1;
                continue;
            }
            if (eaten < food.length && food[eaten][0] == r && food[eaten][1] == c) {
                eaten++;
            } else {
                body.remove(0);
            }
            boolean hit = false;
            for (int[] cell : body) {
                if (cell[0] == r && cell[1] == c) hit = true;
            }
            if (hit) {
                over = true;
                out[k] = -1;
                continue;
            }
            body.add(new int[] { r, c });
            out[k] = eaten;
        }
        return out;
    }
}
