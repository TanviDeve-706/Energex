import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import type { EnergyOffer } from "@shared/schema";

export default function TransactionChart() {
  const { data: offersData } = useQuery<{ offers: EnergyOffer[] }>({
    queryKey: ['/api/energy/offers'],
  });

  const offers = offersData?.offers || [];

  const chartData = offers.reduce((acc: any[], offer) => {
    const energyType = offer.energyType.charAt(0).toUpperCase() + offer.energyType.slice(1);
    const existing = acc.find(item => item.type === energyType);
    
    if (existing) {
      existing.totalEnergy += parseFloat(offer.energyAmount);
      existing.offerCount += 1;
    } else {
      acc.push({
        type: energyType,
        totalEnergy: parseFloat(offer.energyAmount),
        offerCount: 1,
      });
    }
    
    return acc;
  }, []);

  const sortedData = chartData.sort((a, b) => b.totalEnergy - a.totalEnergy);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card>
        <CardHeader>
          <CardTitle data-testid="text-chart-title">Energy Offers by Type</CardTitle>
        </CardHeader>
        <CardContent>
          {sortedData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={sortedData}>
                <defs>
                  <linearGradient id="solarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(43, 100%, 50%)" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="hsl(43, 100%, 50%)" stopOpacity={0.6}/>
                  </linearGradient>
                  <linearGradient id="windGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(200, 100%, 50%)" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="hsl(200, 100%, 50%)" stopOpacity={0.6}/>
                  </linearGradient>
                  <linearGradient id="hydroGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(220, 90%, 60%)" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="hsl(220, 90%, 60%)" stopOpacity={0.6}/>
                  </linearGradient>
                  <linearGradient id="otherGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.6}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="type" className="text-muted-foreground" />
                <YAxis className="text-muted-foreground" label={{ value: 'Total Energy (kWh)', angle: -90, position: 'insideLeft' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px"
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === 'totalEnergy') return [parseFloat(value).toFixed(2) + ' kWh', 'Total Energy'];
                    if (name === 'offerCount') return [value, 'Number of Offers'];
                    return [value, name];
                  }}
                />
                <Legend 
                  formatter={(value) => {
                    if (value === 'totalEnergy') return 'Total Energy (kWh)';
                    if (value === 'offerCount') return 'Number of Offers';
                    return value;
                  }}
                />
                <Bar 
                  dataKey="totalEnergy" 
                  fill="url(#solarGradient)"
                  radius={[8, 8, 0, 0]}
                  data-testid="bar-total-energy"
                />
                <Bar 
                  dataKey="offerCount" 
                  fill="hsl(var(--primary))"
                  radius={[8, 8, 0, 0]}
                  data-testid="bar-offer-count"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground" data-testid="text-no-data">
              No energy offers available yet
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
