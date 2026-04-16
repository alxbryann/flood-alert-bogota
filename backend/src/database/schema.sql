-- Habilitar extensión UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de alertas
CREATE TABLE IF NOT EXISTS alerts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  location VARCHAR(200) NOT NULL,
  latitude DECIMAL(9,6),
  longitude DECIMAL(9,6),
  active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts(active);
CREATE INDEX IF NOT EXISTS idx_alerts_created_by ON alerts(created_by);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at DESC);

-- Row Level Security (RLS)
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

-- Policy: cualquiera puede leer alertas activas
CREATE POLICY "Anyone can view active alerts"
  ON alerts FOR SELECT
  USING (active = true);

-- Policy: usuarios autenticados pueden crear alertas
CREATE POLICY "Authenticated users can create alerts"
  ON alerts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Policy: creadores pueden actualizar sus propias alertas
CREATE POLICY "Creators can update their alerts"
  ON alerts FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- Policy: creadores pueden eliminar sus propias alertas
CREATE POLICY "Creators can delete their alerts"
  ON alerts FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para updated_at
CREATE TRIGGER update_alerts_updated_at
  BEFORE UPDATE ON alerts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insertar datos de prueba
INSERT INTO alerts (title, description, severity, location, latitude, longitude, active, created_by) VALUES
  ('Alerta de inundación - Río Bogotá', 'Se detectó aumento crítico del nivel del Río Bogotá en el sector de Fontibón. Se recomienda evacuar zonas aledañas.', 'critical', 'Fontibón, Bogotá', 4.6731, -74.1469, true, NULL),
  ('Lluvia intensa - Zona Norte', 'Precipitaciones intensas detectadas en la localidad de Suba. Posible acumulación de agua en vías.', 'high', 'Suba, Bogotá', 4.7412, -74.0878, true, NULL),
  ('Monitoreo activo - Humedal Jaboque', 'El sensor del Humedal Jaboque reporta niveles sobre el promedio. Situación bajo monitoreo.', 'medium', 'Engativá, Bogotá', 4.6997, -74.1283, true, NULL);
