import java.util.*;

interface Area { double of(int[] d); }

class Solution {
    public String solve(Shape[] shapes) {
        Map<String, Area> table = new HashMap<>();
        table.put("circle", d -> Math.PI * d[0] * d[0]);
        table.put("rectangle", d -> (double) d[0] * d[1]);
        table.put("square", d -> (double) d[0] * d[0]);
        StringBuilder sb = new StringBuilder();
        double total = 0;
        for (Shape s : shapes) {
            double a = table.getOrDefault(s.kind, table.get("square")).of(s.dims);
            total += a;
            sb.append(s.kind).append(' ').append(new java.math.BigDecimal(a).setScale(2, java.math.RoundingMode.HALF_UP).toPlainString()).append('\n');
        }
        sb.append("total ").append(new java.math.BigDecimal(total).setScale(2, java.math.RoundingMode.HALF_UP).toPlainString());
        return sb.toString();
    }
}
